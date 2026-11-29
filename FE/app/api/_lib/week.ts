/** Thứ Hai của tuần hiện tại theo giờ Việt Nam, dạng 'YYYY-MM-DD'. */
export function currentWeekStart(now = new Date()): string {
  // Dời sang UTC+7 rồi làm việc bằng các hàm UTC.
  const vn = new Date(now.getTime() + 7 * 3600_000);
  const dow = vn.getUTCDay(); // 0 = CN
  const diff = dow === 0 ? -6 : 1 - dow;
  vn.setUTCDate(vn.getUTCDate() + diff);
  return vn.toISOString().slice(0, 10);
}
