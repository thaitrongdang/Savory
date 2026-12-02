'use client'

import { CalendarDays, ChefHat, ClipboardCheck, Refrigerator, ShieldAlert, Users, Wallet, type LucideIcon } from 'lucide-react'
import { DIETS, SPICES } from '@/data/mock'
import { Button } from '@/components/ui'
import { draftCounts, type OnboardingDraft } from '@/lib/draft'
import { normalizeCookDates } from '@/lib/cookDates'
import { formatMoney, SLOT_LABEL } from '@/lib/format'
import { trAllergen, trPantryItem } from '@/lib/i18n/en'
import { SLOT_ORDER } from '@/lib/planner'
import { useLang } from '@/state/LanguageContext'
import { DIET_EN } from './TasteStep'

const SLOT_EN = { sang: 'Breakfast', trua: 'Lunch', toi: 'Dinner' } as const

function Row({ icon: Icon, label, value, onEdit, editLabel }: { icon: LucideIcon; label: string; value: string; onEdit: () => void; editLabel: string }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-ink/70">
        <Icon size={15} strokeWidth={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-medium text-muted">{label}</p>
        <p className="mt-0.5 text-[14px] leading-snug font-medium text-ink">{value}</p>
      </div>
      <button type="button" onClick={onEdit} className="shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold text-terra">
        {editLabel}
      </button>
    </div>
  )
}

/**
 * Hộp xác nhận trước khi lên thực đơn: tóm tắt hồ sơ vừa khai báo. Xác nhận thì lập kế hoạch,
 * chưa thì quay lại đúng bước cần sửa (dữ liệu đã nhập được giữ nguyên).
 */
export function ConfirmProfileSheet({
  draft,
  regenerating,
  onConfirm,
  onEdit,
  onClose,
}: {
  draft: OnboardingDraft
  /** Đã có thực đơn: lên lại sẽ thay thực đơn hiện tại. */
  regenerating: boolean
  onConfirm: () => void
  /** Quay lại bước khai báo (0..4) để sửa. */
  onEdit: (step: number) => void
  onClose: () => void
}) {
  const { lang, t } = useLang()
  const en = lang === 'en'
  const { adults, children, portions, meals } = draftCounts(draft)
  const days = normalizeCookDates(draft.cookDates).length
  const slotList = SLOT_ORDER.filter((s) => draft.mealSlots.includes(s))
    .map((s) => (en ? SLOT_EN[s] : SLOT_LABEL[s].replace('Bữa ', '')))
    .join(', ')
  const slotsText = slotList.charAt(0).toUpperCase() + slotList.slice(1)
  const portionsText = Number.isInteger(portions) ? String(portions) : String(portions).replace('.', en ? '.' : ',')
  const diet = en ? DIET_EN[draft.diet] ?? draft.diet : DIETS.find((d) => d.id === draft.diet)?.label ?? draft.diet
  const allergies = draft.allergies.map((a) => trAllergen(a, lang))
  const extras = draft.pantry.filter((p) => !SPICES.includes(p)).map((p) => trPantryItem(p, lang))
  const pantryText = extras.length
    ? `${extras.slice(0, 3).join(', ')}${extras.length > 3 ? (en ? ` +${extras.length - 3} more` : ` +${extras.length - 3} món`) : ''}`
    : t('Chỉ gia vị cơ bản', 'Basic seasonings only')
  const budget = formatMoney(Number(draft.budget) || 0)
  const edit = t('Sửa', 'Edit')

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-[rgba(28,26,24,0.55)]" role="dialog" aria-modal="true" aria-labelledby="confirm-profile-title">
      <button type="button" aria-label={t('Đóng', 'Close')} className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className="animate-sheet-up relative max-h-[92%] w-full overflow-y-auto rounded-t-[30px] bg-cream px-5 pt-5 pb-[max(20px,env(safe-area-inset-bottom))] text-ink">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-terra text-white">
            <ClipboardCheck size={20} strokeWidth={2} />
          </span>
          <div>
            <h2 id="confirm-profile-title" className="text-[20px] leading-tight font-bold tracking-[-0.02em]">
              {t('Chốt hồ sơ trước khi lên thực đơn?', 'Lock in your profile?')}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              {t(
                'Savory AI sẽ lên thực đơn, giỏ hàng và ngân sách theo đúng thông tin dưới đây. Kiểm tra lại một lần nhé.',
                'Savory AI will build your meal plan, cart and budget from exactly what’s below. Take a quick look.',
              )}
            </p>
          </div>
        </div>

        <div className="mt-3 divide-y divide-ink/[0.06] rounded-[20px] bg-sand px-3">
          <Row
            icon={Users}
            label={t('Số người ăn', 'Household')}
            value={en ? `${adults} adults · ${children} kids · ${portionsText} servings/meal` : `${adults} người lớn · ${children} trẻ em · ${portionsText} suất/bữa`}
            onEdit={() => onEdit(0)}
            editLabel={edit}
          />
          <Row
            icon={CalendarDays}
            label={t('Lịch nấu', 'Cooking schedule')}
            value={en ? `${slotsText} · ${days} days · ${meals} meals` : `${slotsText} · ${days} ngày · ${meals} bữa`}
            onEdit={() => onEdit(1)}
            editLabel={edit}
          />
          <Row
            icon={ShieldAlert}
            label={t('Chế độ ăn & dị ứng', 'Diet & allergies')}
            value={`${diet} · ${allergies.length ? `${t('Dị ứng', 'Allergies')}: ${allergies.join(', ')}` : t('Không dị ứng', 'No allergies')}`}
            onEdit={() => onEdit(2)}
            editLabel={edit}
          />
          <Row icon={Refrigerator} label={t('Đồ có sẵn', 'Pantry')} value={pantryText} onEdit={() => onEdit(3)} editLabel={edit} />
          <Row
            icon={Wallet}
            label={t('Ngân sách & bếp', 'Budget & kitchen')}
            value={en ? `${budget} / week · ${draft.equipment.length} appliances · ≤ ${draft.maxCookMinutes} min` : `${budget} / tuần · ${draft.equipment.length} thiết bị · ≤ ${draft.maxCookMinutes} phút`}
            onEdit={() => onEdit(4)}
            editLabel={edit}
          />
        </div>

        {regenerating && (
          <p className="mt-3 flex items-start gap-2 rounded-[16px] bg-amber-wash px-3.5 py-2.5 text-[12.5px] leading-relaxed text-amber">
            <ChefHat size={15} strokeWidth={1.9} className="mt-px shrink-0" />
            {t('Thực đơn tuần hiện tại sẽ được thay bằng thực đơn mới.', 'Your current weekly plan will be replaced by the new one.')}
          </p>
        )}

        <div className="mt-4 space-y-2">
          <Button block size="lg" variant="dark" onClick={onConfirm} data-guide="confirm-profile">
            {regenerating ? t('Xác nhận & lên lại thực đơn', 'Confirm & rebuild my plan') : t('Xác nhận & lên thực đơn', 'Confirm & build my plan')}
          </Button>
          <Button block size="lg" variant="secondary" onClick={() => onEdit(0)}>
            {t('Chưa, sửa lại hồ sơ', 'Not yet, edit my profile')}
          </Button>
        </div>
      </div>
    </div>
  )
}
