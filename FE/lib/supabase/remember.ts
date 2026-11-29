/**
 * "Ghi nhớ đăng nhập": cookie `sv_remember=0` (cookie phiên, mất khi đóng trình duyệt) báo cho
 * server biết người dùng KHÔNG muốn ghi nhớ → cookie phiên Supabase cũng bị ghi dạng cookie phiên.
 * Không có cookie này = ghi nhớ (mặc định của Supabase: cookie lưu lâu dài, tự làm mới token).
 */
export const REMEMBER_COOKIE = 'sv_remember'
