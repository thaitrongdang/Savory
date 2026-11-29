// Namespace cố định cho toàn bộ thực thể dữ liệu Savory (RFC 4122 v5 deterministic UUID)
// Cài đặt thuần TypeScript (isomorphic) chạy ở cả Node.js server lẫn trình duyệt (< 0.05ms, không cần node:crypto).
const SAVORY_NAMESPACE_BYTES = new Uint8Array([
  0x6b, 0xa7, 0xb8, 0x10, 0x9d, 0xad, 0x11, 0xd1,
  0x80, 0xb4, 0x00, 0xc0, 0x4f, 0xd4, 0x30, 0xc8,
]);

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const utf8Encoder = new TextEncoder();

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/**
 * Thuật toán băm SHA-1 chuẩn RFC 3174 thuần Uint8Array — khớp tuyệt đối từng bit với `node:crypto` `createHash('sha1')`.
 */
function sha1Bytes(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
  const totalLen = data.length + 1 + padLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(data, 0);
  buf[data.length] = 0x80;

  const view = new DataView(buf.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);

  const rotl = (x: number, n: number) => ((x << n) | (x >>> (32 - n))) >>> 0;

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 80; i++) {
      w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;
      if (i < 20) {
        f = ((b & c) | (~b & d)) >>> 0;
        k = 0x5a827999;
      } else if (i < 40) {
        f = (b ^ c ^ d) >>> 0;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = ((b & c) | (b & d) | (c & d)) >>> 0;
        k = 0x8f1bbcdc;
      } else {
        f = (b ^ c ^ d) >>> 0;
        k = 0xca62c1d6;
      }
      const temp = (rotl(a, 5) + f + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = rotl(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out = new Uint8Array(20);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  return out;
}

function bytesToHex(bytes: Uint8Array, length: number): string {
  let hex = '';
  for (let i = 0; i < length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Sinh UUID v5 cố định (deterministic) từ khóa định danh chuỗi (slug).
 * Đảm bảo khớp 100% với cột `id uuid` trong `001_init.sql` của Dũng
 * và chạy được ở cả Server lẫn Client React Component.
 */
export function deterministicUuid(namespaceKey: string): string {
  if (isValidUuid(namespaceKey)) {
    return namespaceKey.toLowerCase();
  }
  const nameBytes = utf8Encoder.encode(namespaceKey.normalize('NFC'));
  const combined = new Uint8Array(SAVORY_NAMESPACE_BYTES.length + nameBytes.length);
  combined.set(SAVORY_NAMESPACE_BYTES, 0);
  combined.set(nameBytes, SAVORY_NAMESPACE_BYTES.length);

  const hash = sha1Bytes(combined);

  // Set version = 5 (0101xxxx)
  hash[6] = (hash[6] & 0x0f) | 0x50;
  // Set RFC 4122 variant (10xxxxxx)
  hash[8] = (hash[8] & 0x3f) | 0x80;

  const hex = bytesToHex(hash, 16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function recipeSlugToUuid(slug: string): string {
  return deterministicUuid(`savory:recipe:${slug}`);
}

export function ingredientSlugToUuid(slug: string): string {
  return deterministicUuid(`savory:ingredient:${slug}`);
}
