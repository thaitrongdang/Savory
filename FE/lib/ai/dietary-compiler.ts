import { zodResponseFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { INGREDIENT_CATALOG, getCatalogIngredient } from './dietary-catalog';
import { getOpenAIClient } from './embed';
import {
  isTermKnownDeterministically,
  normalizeVietnameseText,
  registerCompiledDietaryRule,
  stripNaturalDietaryPrefix,
} from './normalize';

const CompiledRuleItemSchema = z.object({
  raw_input: z.string(),
  matched_catalog_slugs: z.array(z.string()),
  extra_terms_vi: z.array(z.string()),
  extra_terms_en: z.array(z.string()),
  safe_compounds: z.array(z.string()),
});

const CompiledDietaryBatchSchema = z.object({
  rules: z.array(CompiledRuleItemSchema),
});

const ATTEMPTED_PHRASES = new Set<string>();

/**
 * Bộ biên dịch ngữ nghĩa 2 lớp (Layer 1 — AI Semantic Compiler):
 * Khi người dùng tự nhập bất kỳ cụm từ tự nhiên nào ngoài danh mục có sẵn (ví dụ:
 * "rau họ cải", "hải sản hai mảnh vỏ", "trái cây họ cam quýt", "món cuốn", "nightshades"...),
 * hàm này gọi `gpt-4o-mini` Structured Outputs đúng 1 lần để biên dịch thành danh sách
 * nguyên liệu `INGREDIENT_CATALOG` + từ khóa VI/EN + từ ghép an toàn (`safe_compounds`),
 * rồi nạp thẳng vào bộ lọc cứng `< 1ms` trong `normalize.ts`.
 */
export async function ensureDietaryTermsCompiled(rawInputs: string[]): Promise<void> {
  const unknownInputs: string[] = [];
  for (const raw of rawInputs) {
    const cleaned = stripNaturalDietaryPrefix(raw);
    if (!cleaned || cleaned.length < 2) continue;
    if (isTermKnownDeterministically(cleaned) || ATTEMPTED_PHRASES.has(cleaned)) continue;
    unknownInputs.push(cleaned);
  }

  if (unknownInputs.length === 0) return;

  const uniqueUnknown = Array.from(new Set(unknownInputs)).slice(0, 15);
  for (const u of uniqueUnknown) ATTEMPTED_PHRASES.add(u);

  const client = getOpenAIClient();
  if (!client) return;

  const catalogSummary = INGREDIENT_CATALOG.map(
    (c) => `${c.slug}: ${c.name_vi} / ${c.name_en}`,
  ).join('\n');

  try {
    const completion = await client.chat.completions.parse(
      {
        model: 'gpt-4o-mini',
        temperature: 0.1,
        messages: [
          {
            role: 'system',
            content: [
              'You are a clinical nutritionist and Vietnamese/English culinary food-safety compiler.',
              'For each user-entered dietary restriction / allergy / dislike phrase:',
              '1. Select ALL matching ingredient slugs from the provided CATALOG SLUGS.',
              '2. Provide additional exact Vietnamese (`extra_terms_vi`) and English (`extra_terms_en`) ingredient or dish keywords that belong to that restriction.',
              '3. Provide `safe_compounds` (phrases that share a substring word but are completely unrelated/safe, e.g., if blocking "bơ" butter, "quả bơ" avocado is safe; if blocking "sữa", "nước cốt dừa" is safe).',
              '',
              'CATALOG SLUGS:',
              catalogSummary,
            ].join('\n'),
          },
          {
            role: 'user',
            content: JSON.stringify({ phrases: uniqueUnknown }),
          },
        ],
        response_format: zodResponseFormat(
          CompiledDietaryBatchSchema,
          'savory_dietary_compiler',
        ),
      },
      { signal: AbortSignal.timeout(7000) },
    );

    const parsed = completion.choices[0]?.message?.parsed;
    if (!parsed) return;

    for (const item of parsed.rules) {
      const expandedTerms = new Set<string>();
      expandedTerms.add(normalizeVietnameseText(item.raw_input));

      for (const slug of item.matched_catalog_slugs) {
        const cat = getCatalogIngredient(slug);
        if (cat) {
          expandedTerms.add(normalizeVietnameseText(cat.name_vi));
          expandedTerms.add(normalizeVietnameseText(cat.name_en));
          for (const a of cat.aliases_vi) expandedTerms.add(normalizeVietnameseText(a));
          for (const a of cat.aliases_en) expandedTerms.add(normalizeVietnameseText(a));
        }
      }
      for (const t of item.extra_terms_vi) {
        if (t.trim()) expandedTerms.add(normalizeVietnameseText(t));
      }
      for (const t of item.extra_terms_en) {
        if (t.trim()) expandedTerms.add(normalizeVietnameseText(t));
      }

      registerCompiledDietaryRule(
        item.raw_input,
        Array.from(expandedTerms),
        item.safe_compounds,
      );
    }
  } catch {
    // Nếu mạng chập chờn hoặc timeout, cho phép biên dịch lại ở lần sau và vẫn giữ khớp từ vựng trực tiếp
    for (const u of uniqueUnknown) ATTEMPTED_PHRASES.delete(u);
  }
}
