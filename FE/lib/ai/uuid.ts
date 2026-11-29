import { createHash } from 'node:crypto';

// Namespace cố định cho toàn bộ thực thể dữ liệu Savory (RFC 4122 v5 deterministic UUID)
const SAVORY_NAMESPACE_HEX = '6ba7b8109dad11d180b400c04fd430c8';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/**
 * Sinh UUID v5 cố định (deterministic) từ khóa định danh chuỗi (slug).
 * Đảm bảo khớp 100% với cột `id uuid` trong `001_init.sql` của Dũng
 * và cho ra cùng một UUID duy nhất trên mọi máy / mọi lần chạy seed.
 */
export function deterministicUuid(namespaceKey: string): string {
  if (isValidUuid(namespaceKey)) {
    return namespaceKey.toLowerCase();
  }
  const nsBytes = Buffer.from(SAVORY_NAMESPACE_HEX, 'hex');
  const nameBytes = Buffer.from(namespaceKey.normalize('NFC'), 'utf8');
  const hash = createHash('sha1').update(nsBytes).update(nameBytes).digest();

  // Set version = 5 (0101xxxx)
  hash[6] = (hash[6] & 0x0f) | 0x50;
  // Set RFC 4122 variant (10xxxxxx)
  hash[8] = (hash[8] & 0x3f) | 0x80;

  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function recipeSlugToUuid(slug: string): string {
  return deterministicUuid(`savory:recipe:${slug}`);
}

export function ingredientSlugToUuid(slug: string): string {
  return deterministicUuid(`savory:ingredient:${slug}`);
}
