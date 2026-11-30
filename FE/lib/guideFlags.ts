/** Cờ "đã xem tutorial / đã hỏi mục tiêu tiết kiệm" theo từng tài khoản, lưu trên máy. */
export const tourKey = (email: string) => `savory:tour-done:${email}`
export const onbTourKey = (email: string) => `savory:tour-onb-done:${email}`
export const goalKey = (email: string) => `savory:goal-asked:${email}`

export const readFlag = (k: string) => {
  try {
    return localStorage.getItem(k) === '1'
  } catch {
    return true
  }
}
export const writeFlag = (k: string) => {
  try {
    localStorage.setItem(k, '1')
  } catch {
    /* storage disabled */
  }
}
