import type {
  ApiCart,
  ApiErrorBody,
  ApiOrderCreateResponse,
  ApiOrderStatusResponse,
  ApiProfile,
  ApiRecipe,
  ApiSessionUser,
  ApiStoreId,
  ApiTasteProfile,
  ApiWallet,
  ApiWeeklyPlan,
  PlanStepId,
} from './contracts'

export class SavoryApiError extends Error {
  code: string
  status: number
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const data = (await res.json().catch(() => ({}))) as T & Partial<ApiErrorBody>
  if (!res.ok) {
    const err = data.error
    throw new SavoryApiError(
      res.status,
      err?.code ?? 'API_ERROR',
      err?.message ?? 'Không thể kết nối tới máy chủ Savory. Vui lòng thử lại.',
    )
  }
  return data
}

/**
 * Typed frontend API client matching `Triển Khai/PROJECT.md` §6.3.
 * Works out-of-the-box with our Next.js `/api/*` handlers now, and automatically
 * switches to real Supabase + RAG AI + SePay when Đăng & Dũng plug in their logic.
 */
export const savoryApi = {
  /** Đăng nhập tài khoản demo phía server (Supabase, ghi cookie phiên). */
  loginDemo: () => request<{ ok: true; user_id: string }>('/api/auth/demo', { method: 'POST' }),
  /** Tài khoản thật (Supabase Auth): mỗi người một user_id, dữ liệu tách riêng. */
  register: (payload: { full_name: string; email: string; password: string; remember: boolean }) =>
    request<{ user: ApiSessionUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string; remember: boolean }) =>
    request<{ user: ApiSessionUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ user: ApiSessionUser | null }>('/api/auth/me'),

  getProfile: () => request<ApiProfile | null>('/api/profile'),
  saveProfile: (profile: ApiProfile) =>
    request<{ ok: true }>('/api/profile', { method: 'POST', body: JSON.stringify(profile) }),

  getCurrentPlan: () => request<ApiWeeklyPlan | null>('/api/plan/current'),
  getPlanHistory: () => request<Array<ApiWeeklyPlan & { status: 'active' | 'done' }>>('/api/plan/history'),
  generatePlan: (payload: { budget_vnd?: number; profile?: ApiProfile; locale?: 'vi' | 'en' }) =>
    request<ApiWeeklyPlan>('/api/plan/generate', { method: 'POST', body: JSON.stringify(payload) }),
  /**
   * Như generatePlan, nhưng đọc tiến độ thật của server theo từng dòng (NDJSON):
   * `onStep` được gọi ngay khi mỗi giai đoạn bắt đầu / xong, kèm số ms tính từ lúc server nhận yêu cầu.
   */
  generatePlanStream: async (
    payload: { budget_vnd?: number; profile?: ApiProfile; locale?: 'vi' | 'en'; cook_dates?: string[]; ephemeral?: boolean },
    onStep: (e: { step: PlanStepId; status: 'start' | 'done'; ms: number }) => void,
  ): Promise<ApiWeeklyPlan> => {
    const res = await fetch('/api/plan/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
      body: JSON.stringify(payload),
    })
    if (!res.ok || !res.body || !(res.headers.get('content-type') ?? '').includes('ndjson')) {
      const data = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody> & ApiWeeklyPlan
      if (!res.ok) throw new SavoryApiError(res.status, data.error?.code ?? 'API_ERROR', data.error?.message ?? 'Không thể kết nối tới máy chủ Savory. Vui lòng thử lại.')
      return data
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (value) buf += decoder.decode(value, { stream: true })
      let nl: number
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim()
        buf = buf.slice(nl + 1)
        if (!line) continue
        const msg = JSON.parse(line) as
          | { type: 'step'; step: PlanStepId; status: 'start' | 'done'; ms: number }
          | { type: 'result'; plan: ApiWeeklyPlan }
          | { type: 'error'; error: { code: string; message: string } }
        if (msg.type === 'step') onStep(msg)
        else if (msg.type === 'result') return msg.plan
        else throw new SavoryApiError(502, msg.error.code, msg.error.message)
      }
      if (done) break
    }
    throw new SavoryApiError(502, 'STREAM_CLOSED', 'Kết nối tới Savory AI bị ngắt. Vui lòng thử lại.')
  },
  swapMeal: (payload: {
    plan_id: string
    day: number
    meal: 'breakfast' | 'lunch' | 'dinner'
    profile?: ApiProfile
    locale?: 'vi' | 'en'
  }) => request<ApiWeeklyPlan>('/api/plan/swap', { method: 'POST', body: JSON.stringify(payload) }),

  getRecipe: (id: string, servings?: number, locale?: 'vi' | 'en') => {
    const qs = new URLSearchParams()
    if (servings) qs.set('servings', String(servings))
    if (locale) qs.set('locale', locale)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request<ApiRecipe>(`/api/recipes/${encodeURIComponent(id)}${suffix}`)
  },

  submitRating: (payload: { recipe_id: string; stars: number; comment?: string; reasons?: string[] }) =>
    request<{ ok: true }>('/api/ratings', { method: 'POST', body: JSON.stringify(payload) }),
  getTasteProfile: (locale?: 'vi' | 'en') =>
    request<ApiTasteProfile>(`/api/taste${locale ? `?locale=${locale}` : ''}`),

  /** Thực đơn đã lưu: `plan_id`. Tài khoản dùng thử (không lưu DB): gửi kèm `plan.meals` + `pantry_items`. */
  buildCartFromPlan: (payload: {
    plan_id?: string
    store?: ApiStoreId
    plan?: { plan_id?: string; meals: Array<{ recipe_id: string; servings: number }> }
    pantry_items?: string[]
  }) =>
    request<ApiCart>('/api/cart/from-plan', { method: 'POST', body: JSON.stringify(payload) }),

  /** Tạo đơn thật: tổng tiền tính lại ở server; `exclude_ingredient_ids` = món bỏ tick ở giỏ hàng. */
  createOrder: (payload: { plan_id: string; store: 'coop' | 'go'; exclude_ingredient_ids?: string[] }) =>
    request<ApiOrderCreateResponse>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrderStatus: (orderId: string) => request<ApiOrderStatusResponse>(`/api/orders/${encodeURIComponent(orderId)}`),
  /** Nút "Giả lập thanh toán" (chỉ tài khoản demo). */
  simulatePayment: (orderId: string) =>
    request<ApiOrderStatusResponse>(`/api/orders/${encodeURIComponent(orderId)}/simulate-payment`, { method: 'POST' }),

  getWallet: () => request<ApiWallet>('/api/wallet'),
  transferSavings: (amount_vnd: number) =>
    request<ApiWallet>('/api/savings/transfer', { method: 'POST', body: JSON.stringify({ amount_vnd }) }),
}
