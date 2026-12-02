'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Cart, MealSlot, Order, Profile, StoreId, TasteProfile, Wallet, WeeklyPlan } from '@/lib/types'
import { isValidUuid } from '@/lib/ai/uuid'
import { FEEDBACK_REASONS, cartItems, defaultProfile, defaultTaste, defaultWallet, findRecipe, recipeById, storeTotal, stores } from '@/data/mock'
import { buildDemoPlan, generatePlan, portionsOf, swapMeal } from '@/lib/planner'
import { defaultDraft, draftFromProfile, profileFromDraft, type OnboardingDraft } from '@/lib/draft'
import { todayIso } from '@/lib/cookDates'
import { currentMondayIso, currentVnIsoWeekKey, isPlanCycleFinished, todayDayIndex } from '@/lib/calendar'
import { savoryApi } from '@/lib/api/client'
import { fromApiCarts, fromApiOrder, fromApiProfile, fromApiRecipe, fromApiWallet, fromApiWeeklyPlan, toApiProfile } from '@/lib/api/mappers'
import { registerApiRecipes } from '@/lib/api/recipeRegistry'
import type { ApiPlanMeal, ApiSessionUser, ApiWeeklyPlan, PlanStepId } from '@/lib/api/contracts'
import { useLang } from './LanguageContext'

const USE_API = process.env.NEXT_PUBLIC_USE_API !== 'false'

const SLOT_TO_API: Record<MealSlot, ApiPlanMeal['meal']> = {
  sang: 'breakfast',
  trua: 'lunch',
  toi: 'dinner',
}

let sessionAuthInFlight: Promise<void> | null = null

/** Thứ tự các giai đoạn tạo thực đơn — khớp với server (POST /api/plan/generate, NDJSON). */
export const GEN_STEPS: PlanStepId[] = ['guard', 'retrieve', 'ai', 'budget', 'save']
export interface GenStep {
  status: 'idle' | 'active' | 'done'
  /** ms tính từ lúc server nhận yêu cầu */
  startMs?: number
  endMs?: number
  /** Date.now() lúc trình duyệt nhận tin "bắt đầu" / "xong" — số giây hiển thị khớp với đồng hồ trên màn */
  startAt?: number
  endAt?: number
}
/** Tiến độ tạo thực đơn theo thời gian thực, để màn chờ hiển thị đúng như server đang chạy. */
export interface GenProgress {
  /** Date.now() lúc gửi yêu cầu (đồng hồ chạy từ đây) */
  startedAt: number
  /** Date.now() lúc có kết quả; null khi còn đang chạy */
  finishedAt: number | null
  steps: Record<PlanStepId, GenStep>
}
const freshGen = (): GenProgress => ({
  startedAt: Date.now(),
  finishedAt: null,
  steps: Object.fromEntries(GEN_STEPS.map((k) => [k, { status: 'idle' }])) as Record<PlanStepId, GenStep>,
})
/** Một tuần đã lên thực đơn, để hiện trên lịch tháng. */
export interface HistoryWeek {
  id: string
  /** Thứ Hai của tuần, YYYY-MM-DD */
  weekStart: string
  active: boolean
  plan: WeeklyPlan
  api?: ApiWeeklyPlan
}

/** Giữ màn "đã xong" một nhịp để người dùng thấy bước cuối tối đi trước khi vào thực đơn. */
const GEN_DONE_HOLD_MS = 900
/**
 * Chỉ được tự đăng nhập tài khoản demo phía server khi người dùng đang mở tài khoản demo.
 * Tài khoản thật (đăng ký / Google) mất phiên thì KHÔNG được rơi về demo, kẻo dữ liệu bị lẫn.
 */
let demoFallback = true
/**
 * Tăng mỗi lần người dùng tự đăng nhập / đăng ký / đăng xuất. Lệnh kiểm tra phiên lúc tải trang
 * (`/api/auth/me`) có thể về muộn vài giây khi server vừa khởi động; nếu trong lúc đó người dùng đã
 * đăng nhập thì kết quả cũ phải bị bỏ qua, kẻo đá người dùng ra màn đăng nhập.
 */
let authEpoch = 0
function ensureBackendSession(): Promise<void> {
  if (!USE_API) return Promise.resolve()
  if (sessionAuthInFlight) return sessionAuthInFlight
  sessionAuthInFlight = savoryApi
    .me()
    .then(({ user }) => {
      if (!user && demoFallback) return savoryApi.loginDemo().then(() => undefined)
    })
    .catch(() => undefined)
    .finally(() => {
      sessionAuthInFlight = null
    })
  return sessionAuthInFlight
}

/** Mở phiên demo phía server; các lệnh gọi API khác chờ xong mới chạy (tránh đọc nhầm phiên cũ). */
function startDemoBackendSession() {
  if (!USE_API) return
  sessionAuthInFlight = savoryApi
    .loginDemo()
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      sessionAuthInFlight = null
    })
}

/** Lấy chi tiết các món trong plan từ API (món thật trong DB) và đưa vào kho món của FE. */
async function loadPlanRecipes(plan: ApiWeeklyPlan) {
  const firstMeal = new Map<string, ApiWeeklyPlan['meals'][number]>()
  for (const m of plan.meals) if (!firstMeal.has(m.recipe_id)) firstMeal.set(m.recipe_id, m)
  const missing = [...firstMeal.values()].filter((m) => !findRecipe(m.recipe_id))
  const loaded = await Promise.all(
    missing.map((m) =>
      savoryApi
        .getRecipe(m.recipe_id)
        .then((r) => fromApiRecipe(r, { costPerServing: Math.round(m.est_cost_vnd / Math.max(1, m.servings)) }))
        .catch(() => null),
    ),
  )
  registerApiRecipes(loaded.filter((r): r is NonNullable<typeof r> => r !== null))
}

interface Account {
  email: string
  /** Chỉ dùng khi chạy không có API (NEXT_PUBLIC_USE_API=false). Tài khoản thật để Supabase giữ mật khẩu. */
  password: string
  name: string
  profile: Profile | null
  plan: WeeklyPlan | null
  taste: TasteProfile
  saved: string[]
  wallet: Wallet
  weekTransferred: boolean
  order: Order | null
  /** ISO week identifier (e.g. "2026-W48") for automatic Monday new-week rollover */
  weekKey?: string
}

export type PlanStatus = 'idle' | 'loading' | 'error'
export type AuthResult = { error: string } | { hasProfile: boolean }

interface AppState {
  session: { email: string; name: string } | null
  /** Đã kiểm tra xong phiên đăng nhập phía server (sau khi tải trang / quay về từ Google). */
  authReady: boolean
  login: (email: string, password: string, remember: boolean) => Promise<AuthResult>
  register: (name: string, email: string, password: string, remember: boolean) => Promise<AuthResult>
  loginDemo: () => void
  ensureDemo: () => void
  logout: () => void
  deleteAccount: () => void
  updateDisplayName: (name: string) => void

  profile: Profile | null
  draft: OnboardingDraft
  updateDraft: (patch: Partial<OnboardingDraft>) => void
  onboardingStep: number
  setOnboardingStep: (n: number) => void
  completeOnboarding: () => void
  /** Re-open onboarding pre-filled from the saved profile (unsaved edits are discarded). */
  startEditProfile: () => void

  plan: WeeklyPlan | null
  planStatus: PlanStatus
  planError: string
  regenerate: () => void
  /** Bắt đầu gọi AI ngay khi màn chờ hiện (không còn chạy hoạt ảnh giả trước). */
  startGeneration: () => void
  genProgress: GenProgress | null
  /** Các tuần đã lên thực đơn (mới nhất trước); null = chưa tải */
  planHistory: HistoryWeek[] | null
  loadPlanHistory: () => Promise<void>
  /** Tải chi tiết món (ảnh, đạm, tinh bột) của một tuần cũ trước khi xem ngày */
  loadWeekRecipes: (weekId: string) => Promise<void>
  /** Đổi lần lượt mọi bữa của một ngày trong tuần đang dùng; trả số bữa đã đổi */
  swapDay: (day: number) => Promise<number>
  swap: (mealId: string) => boolean | Promise<boolean>
  selectedDay: number
  setSelectedDay: (d: number) => void

  servingsFor: (recipeId: string) => number
  /** True once the user changed servings on any recipe (guided tour checkpoint). */
  servingsTouched: boolean
  setServings: (recipeId: string, n: number) => void
  taste: TasteProfile
  rate: (recipeId: string, stars: number) => void
  submitFeedback: (recipeId: string, reasonIds: string[], text: string) => string[]
  saved: string[]
  toggleSave: (recipeId: string) => void

  cart: Cart
  excluded: string[]
  toggleItem: (itemId: string) => void
  selectStore: (id: StoreId) => void
  cartTotal: number
  order: Order | null
  /** Tạo đơn: qua API thật khi giỏ hàng là giỏ thật (Co.op/GO!), không thì tạo cục bộ. Trả về id đơn. */
  createOrder: () => Promise<string>
  /** Mã QR hết hạn: tạo đơn mới (đơn thật) hoặc làm mới mã (đơn cục bộ). Trả về id đơn mới. */
  renewOrder: () => Promise<string | null>
  /** Nút "Giả lập thanh toán": đơn thật gọi API (mọi tài khoản, chỉ đơn của chính mình). */
  markPaid: () => Promise<void>
  /** Đọc lại trạng thái đơn thật (màn thanh toán gọi mỗi 3 giây). */
  syncOrder: () => Promise<void>
  orderError: string

  weekBudget: number
  spent: number
  /** Phần còn lại của tuần: từ sổ cái thật khi có, không thì ngân sách − đã chi. */
  remaining: number
  wallet: Wallet
  weekTransferred: boolean
  /** Đọc lại ví thật từ /api/wallet. */
  refreshWallet: () => Promise<void>
  transferSavings: () => Promise<void>
  updateSavingsGoal: (goalName: string, goalAmount: number) => void
  walletError: string
  /** Reset weekly order/plan/cart for a brand-new week while preserving savings balance & learned AI taste profile. */
  startNewWeek: (mode: 'edit' | 'quick') => void
  reset: () => void
}

const STORAGE_KEY = 'savory:v2'
const DEMO_EMAIL = defaultProfile.email
const emptyTaste: TasteProfile = { ratings: {}, tagAffinity: {}, traits: [], feedback: {} }
const emptyWallet: Wallet = { savingsBalance: 0, goalName: '', goalAmount: 0, streakWeeks: 0, transactions: [] }

function currentIsoWeekKey(now = new Date()): string {
  return currentVnIsoWeekKey(now)
}

interface Persisted {
  accounts: Record<string, Account>
  sessionEmail: string | null
}

function load(): Persisted {
  if (typeof window === 'undefined') return { accounts: {}, sessionEmail: null }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Persisted
      const accounts = { ...(parsed.accounts ?? {}) }
      delete accounts[DEMO_EMAIL]
      const sessionEmail = parsed.sessionEmail === DEMO_EMAIL ? null : (parsed.sessionEmail ?? null)
      return { accounts, sessionEmail }
    }
  } catch {
    /* ignore corrupt storage */
  }
  return { accounts: {}, sessionEmail: null }
}

/** Fill fields added in later versions & auto-rollover weekly state when a new calendar week starts. */
const normalize = (a: Partial<Account> & Pick<Account, 'email'>): Account => {
  const thisWeek = currentIsoWeekKey()
  const isDemo = a.email === DEMO_EMAIL
  // Auto-reset when Monday arrives OR when today has passed the user's last selected cooking day (real accounts)
  const cycleEnded = !isDemo && isPlanCycleFinished(a.plan, a.weekKey)
  return {
    password: '',
    name: a.email.split('@')[0],
    profile: null,
    plan: null,
    saved: [],
    wallet: { ...emptyWallet },
    weekTransferred: false,
    order: null,
    ...a,
    weekKey: thisWeek,
    ...(cycleEnded ? { plan: null, order: null, weekTransferred: false } : {}),
    taste: { ...emptyTaste, ...a.taste },
  }
}

const newAccount = (email: string, password: string, name: string): Account =>
  normalize({ email, password, name, wallet: { ...emptyWallet } })

const demoAccount = (): Account =>
  normalize({
    email: DEMO_EMAIL,
    password: 'savory2026',
    name: defaultProfile.displayName,
    profile: defaultProfile,
    plan: buildDemoPlan(defaultProfile, defaultTaste.ratings),
    taste: defaultTaste,
  })

const firstCookDay = (p: Profile | null) => {
  // Ngày nấu tự chọn: mở sẵn ngày nấu gần nhất từ hôm nay (chỉ số theo thứ tự ngày nấu).
  if (p?.cookDates?.length) {
    const t = todayIso()
    const i = p.cookDates.findIndex((d) => d >= t)
    return i >= 0 ? i : 0
  }
  if (!p || !p.cookDays.length) return todayDayIndex()
  const today = todayDayIndex()
  const upcoming = p.cookDays.filter((d) => d >= today).sort((a, b) => a - b)
  return upcoming.length > 0 ? upcoming[0] : Math.min(...p.cookDays)
}
const randomCode = () => 'SV' + Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')

const Ctx = createContext<AppState | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang()
  const [store, setStore] = useState<Persisted>({ accounts: {}, sessionEmail: null })
  const [hydrated, setHydrated] = useState(false)
  const [authReady, setAuthReady] = useState(!USE_API)
  const storeRef = useRef(store)
  storeRef.current = store
  useEffect(() => {
    const loaded = load()
    demoFallback = false
    setStore(loaded)
    setHydrated(true)
  }, [])
  const raw = store.sessionEmail ? store.accounts[store.sessionEmail] : undefined
  const account = raw ? normalize(raw) : null
  const isDemoSession = store.sessionEmail === DEMO_EMAIL
  const useApiForSession = USE_API && !isDemoSession
  const profile = account?.profile ?? null
  const plan = account?.plan ?? null
  const taste = account?.taste ?? emptyTaste

  const [draft, setDraft] = useState<OnboardingDraft>(() => (profile ? draftFromProfile(profile) : defaultDraft()))
  const [onboardingStep, setOnboardingStep] = useState(0)
  const [planStatus, setPlanStatus] = useState<PlanStatus>('idle')
  const [planError, setPlanError] = useState('')
  const [genProgress, setGenProgress] = useState<GenProgress | null>(null)
  const genRunRef = useRef(0)
  const genActiveRef = useRef(false)
  const [planHistory, setPlanHistory] = useState<HistoryWeek[] | null>(null)
  const [selectedDay, setSelectedDay] = useState(() => firstCookDay(profile))
  const [servings, setServingsMap] = useState<Record<string, number>>({})
  const [selectedStore, setSelectedStore] = useState<StoreId>('coop')
  const [excluded, setExcluded] = useState<string[]>([])
  const [realCartData, setRealCartData] = useState<{ planKey: string; cart: Cart } | null>(null)
  const [serverWallet, setServerWallet] = useState<ReturnType<typeof fromApiWallet> | null>(null)
  const [orderError, setOrderError] = useState('')
  const [walletError, setWalletError] = useState('')
  const syncedSessionRef = useRef<string | null>(null)

  useEffect(() => {
    if (!hydrated) return
    try {
      const accounts = { ...store.accounts }
      delete accounts[DEMO_EMAIL]
      const toPersist: Persisted = {
        accounts,
        sessionEmail: store.sessionEmail === DEMO_EMAIL ? null : store.sessionEmail,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist))
    } catch {
      /* storage full or disabled — keep working in memory */
    }
  }, [store, hydrated])

  const patchAccount = useCallback((patch: Partial<Account> | ((a: Account) => Partial<Account>)) => {
    setStore((s) => {
      const cur = s.sessionEmail ? s.accounts[s.sessionEmail] : undefined
      if (!s.sessionEmail || !cur) return s
      const full = normalize(cur)
      const next = typeof patch === 'function' ? patch(full) : patch
      return { ...s, accounts: { ...s.accounts, [s.sessionEmail]: { ...full, ...next } } }
    })
  }, [])

  const resetSessionUi = (p: Profile | null) => {
    setDraft(p ? draftFromProfile(p) : defaultDraft())
    setOnboardingStep(0)
    setPlanStatus('idle')
    setSelectedDay(firstCookDay(p))
    setServingsMap({})
    setSelectedStore('coop')
    setExcluded([])
    setRealCartData(null)
    setServerWallet(null)
    setOrderError('')
    setWalletError('')
  }

  const refreshTasteFromApi = useCallback(() => {
    if (!USE_API || storeRef.current.sessionEmail === DEMO_EMAIL) return
    void ensureBackendSession()
      .then(() => savoryApi.getTasteProfile(lang))
      .then((tp) => {
        patchAccount((a) => ({
          taste: {
            ...a.taste,
            ratings: tp.ratings_map ? { ...tp.ratings_map, ...a.taste.ratings } : a.taste.ratings,
            aiSummary: tp.summary_vi ?? tp.summary,
            aiSummaryEn: tp.summary_en ?? tp.summary,
            aiLikedTags: tp.liked_tags_vi ?? tp.liked_tags,
            aiLikedTagsEn: tp.liked_tags_en ?? tp.liked_tags,
            aiDislikedTags: tp.disliked_tags_vi ?? tp.disliked_tags,
            aiDislikedTagsEn: tp.disliked_tags_en ?? tp.disliked_tags,
            traits: tp.disliked_tags?.length
              ? [...new Set([...a.taste.traits, ...tp.disliked_tags])]
              : a.taste.traits,
          },
        }))
      })
      .catch(() => {})
  }, [lang, patchAccount])

  // Khi vào phiên làm việc với API thật: đồng bộ thực đơn đang active & hồ sơ khẩu vị trên Supabase
  // (bỏ qua đọc plan cũ nếu người dùng vừa bấm hoàn tất Onboarding / đang sinh thực đơn mới!)
  useEffect(() => {
    if (!hydrated || !authReady || !useApiForSession || !store.sessionEmail || planStatus === 'loading') return
    if (syncedSessionRef.current === store.sessionEmail) return
    syncedSessionRef.current = store.sessionEmail

    let alive = true
    void ensureBackendSession()
      .then(() => Promise.all([savoryApi.getCurrentPlan().catch(() => null), savoryApi.getTasteProfile(lang).catch(() => null)]))
      .then(async ([apiPlan, tp]) => {
        if (!alive) return
        if (apiPlan && isValidUuid(apiPlan.plan_id)) {
          await loadPlanRecipes(apiPlan)
          if (!alive) return
          patchAccount((a) => ({
            plan: fromApiWeeklyPlan(apiPlan, a.profile ? portionsOf(a.profile) : 2),
          }))
        }
        if (tp) {
          patchAccount((a) => ({
            taste: {
              ...a.taste,
              ratings: tp.ratings_map ? { ...tp.ratings_map, ...a.taste.ratings } : a.taste.ratings,
              aiSummary: tp.summary_vi ?? tp.summary,
              aiSummaryEn: tp.summary_en ?? tp.summary,
              aiLikedTags: tp.liked_tags_vi ?? tp.liked_tags,
              aiLikedTagsEn: tp.liked_tags_en ?? tp.liked_tags,
              aiDislikedTags: tp.disliked_tags_vi ?? tp.disliked_tags,
              aiDislikedTagsEn: tp.disliked_tags_en ?? tp.disliked_tags,
            },
          }))
        }
      })
    return () => {
      alive = false
    }
  }, [hydrated, authReady, store.sessionEmail, planStatus, lang, patchAccount])

  // Tự động dựng giỏ hàng Co.op Online & GO! thật từ `/api/cart/from-plan` bất cứ khi nào plan thật thay đổi (kể cả sau khi swap món!)
  const planMealSig = plan && isValidUuid(plan.id) ? `${plan.id}:${plan.meals.map((m) => m.recipeId).join(',')}` : ''
  // Tài khoản dùng thử: thực đơn không lưu DB nên gửi kèm danh sách món để server tính giỏ từ giá thật
  // (trước đây nhánh này rơi về giỏ mẫu cố định, giá không đổi theo thực đơn).
  const inlineCart = USE_API && isDemoSession
  useEffect(() => {
    if (!(useApiForSession || inlineCart) || !plan || !isValidUuid(plan.id) || !planMealSig) return
    if (realCartData?.planKey === planMealSig) return
    const servings = portionsOf(profile ?? defaultProfile)
    const meals = plan.meals.filter((m) => isValidUuid(m.recipeId)).map((m) => ({ recipe_id: m.recipeId, servings }))
    if (inlineCart && !meals.length) return
    const req = (store: 'coop' | 'go') =>
      inlineCart
        ? savoryApi.buildCartFromPlan({ store, plan: { plan_id: plan.id, meals }, pantry_items: profile?.pantry ?? [] })
        : savoryApi.buildCartFromPlan({ plan_id: plan.id, store })

    let alive = true
    void (inlineCart ? Promise.resolve() : ensureBackendSession())
      .then(() => Promise.all([req('coop'), req('go')]))
      .then(([coopCart, goCart]) => {
        if (!alive) return
        const mapped = fromApiCarts(coopCart, goCart)
        setRealCartData({ planKey: planMealSig, cart: mapped.cart })
        setSelectedStore(mapped.cart.selectedStore)
        setExcluded(mapped.pantryIds)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [plan, planMealSig, realCartData?.planKey, inlineCart, profile])

  const enterSession = (acc: Account) => {
    authEpoch++
    demoFallback = false
    syncedSessionRef.current = null
    setStore((s) => ({ accounts: { ...s.accounts, [acc.email]: acc }, sessionEmail: acc.email }))
    resetSessionUi(acc.profile)
  }

  /**
   * Vào phiên của tài khoản thật (Supabase Auth). Dữ liệu cục bộ được lưu riêng theo email,
   * dữ liệu trên server tách theo user_id (RLS). Trả về true nếu tài khoản đã có hồ sơ.
   */
  const enterRealUser = async (user: ApiSessionUser): Promise<boolean> => {
    const key = user.email.trim().toLowerCase()
    const cached = storeRef.current.accounts[key]
    const acc = cached
      ? normalize({ ...cached, password: '', name: user.full_name || cached.name })
      : newAccount(key, '', user.full_name || key.split('@')[0])
    enterSession(acc)
    if (acc.profile) return true
    // Máy mới / trình duyệt mới: lấy hồ sơ đã lưu trên server (404 = chưa làm onboarding).
    const api = await savoryApi.getProfile().catch(() => null)
    if (!api) return false
    patchAccount({ profile: fromApiProfile(api, { id: `p_${user.id}`, displayName: acc.name, email: key }) })
    return true
  }

  // Tải trang (hoặc quay về từ Google): đối chiếu phiên cookie trên server với tài khoản đang mở ở FE.
  useEffect(() => {
    if (!hydrated || !USE_API) return
    let alive = true
    const epoch = authEpoch
    void savoryApi
      .me()
      .then(async ({ user }) => {
        // Người dùng đã tự đăng nhập/đăng xuất trong lúc chờ: kết quả này đã cũ.
        if (!alive || epoch !== authEpoch) return
        const local = storeRef.current.sessionEmail
        if (user && !user.is_demo) {
          if (local !== user.email.toLowerCase()) await enterRealUser(user)
          else demoFallback = false
        } else if (!user && local && local !== DEMO_EMAIL) {
          // Phiên đã hết (không chọn "Ghi nhớ đăng nhập" rồi đóng trình duyệt): về màn đăng nhập.
          syncedSessionRef.current = null
          setStore((s) => ({ ...s, sessionEmail: null }))
          resetSessionUi(null)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setAuthReady(true)
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  const loginDemo = () => {
    // Tài khoản dùng thử luôn bắt đầu trắng hoàn toàn từ Bước 1 (Onboarding),
    // không lưu localStorage và không tải/ghi dữ liệu Supabase;
    // khi hoàn tất Onboarding sẽ gọi Savory AI thật theo chế độ ephemeral để giám khảo thấy AI chạy trực tiếp.
    authEpoch++
    demoFallback = false
    if (USE_API) void savoryApi.logout().catch(() => {})
    const fresh = newAccount(DEMO_EMAIL, '', 'Khách dùng thử')
    syncedSessionRef.current = DEMO_EMAIL
    setStore((s) => ({ accounts: { ...s.accounts, [DEMO_EMAIL]: fresh }, sessionEmail: DEMO_EMAIL }))
    resetSessionUi(null)
    setPlanHistory(null)
  }
  const logout = () => {
    authEpoch++
    demoFallback = false
    if (USE_API) void savoryApi.logout().catch(() => {})
    syncedSessionRef.current = null
    setStore((s) => ({ ...s, sessionEmail: null }))
    resetSessionUi(null)
  }

  const activeBaseCart = realCartData && planMealSig && realCartData.planKey === planMealSig ? realCartData.cart : null
  const effectiveSelectedStore: StoreId = activeBaseCart
    ? selectedStore === 'coop' || selectedStore === 'go'
      ? selectedStore
      : activeBaseCart.selectedStore
    : selectedStore
  const cart: Cart = activeBaseCart
    ? { ...activeBaseCart, selectedStore: effectiveSelectedStore }
    : { items: cartItems, stores, selectedStore }
  const cartTotal = storeTotal(cart.items, cart.selectedStore, excluded)
  const order = account?.order ?? null
  const weekBudget = plan?.budget ?? profile?.weeklyBudget ?? defaultProfile.weeklyBudget
  const localSpent = order?.status === 'paid' ? order.total : cartTotal
  // Ví thật (sổ cái Supabase) khi đọc được; không thì số liệu cục bộ như trước.
  const shownBudget = serverWallet ? serverWallet.budget : weekBudget
  const spent = serverWallet ? serverWallet.spent : localSpent
  const remaining = serverWallet ? Math.max(0, serverWallet.remaining) : Math.max(0, weekBudget - localSpent)

  const refreshWallet = useCallback(async () => {
    if (!USE_API || storeRef.current.sessionEmail === DEMO_EMAIL) return
    try {
      setServerWallet(fromApiWallet(await savoryApi.getWallet()))
      setWalletError('')
    } catch {
      /* chưa có phiên Supabase (tài khoản cục bộ): giữ ví cục bộ */
    }
  }, [])

  /** Món bỏ tick ở giỏ thật: id dạng `real-<ingredient_id>|<đơn vị>`. */
  const excludedIngredientIds = () =>
    excluded.filter((id) => id.startsWith('real-')).map((id) => id.slice('real-'.length).split('|')[0])

  /** Tạo đơn thật khi giỏ hàng là giỏ thật từ API; trả null nếu không dùng được API. */
  const createServerOrder = async (): Promise<string | null> => {
    const store = cart.selectedStore
    if (!useApiForSession || !activeBaseCart || !plan || (store !== 'coop' && store !== 'go')) return null
    const api = await savoryApi.createOrder({ plan_id: plan.id, store, exclude_ingredient_ids: excludedIngredientIds() })
    const next = fromApiOrder(api)
    patchAccount({ order: next })
    return next.id
  }

  const createLocalOrder = () => {
    const id = `DH${Date.now().toString(36).toUpperCase().slice(-6)}`
    const next: Order = {
      id,
      storeId: cart.selectedStore,
      total: cartTotal,
      itemCount: Math.max(0, cart.items.length - excluded.length),
      transferCode: randomCode(),
      createdAt: Date.now(),
      status: 'pending',
    }
    if (account) patchAccount({ order: next })
    else enterSession({ ...demoAccount(), order: next })
    return id
  }

  const value: AppState = {
    session: account ? { email: account.email, name: account.name } : null,
    authReady,
    login: async (email, password, remember) => {
      const key = email.trim().toLowerCase()
      if (USE_API) {
        try {
          const { user } = await savoryApi.login({ email: key, password, remember })
          return { hasProfile: await enterRealUser(user) }
        } catch (e) {
          return { error: e instanceof Error ? e.message : 'Không đăng nhập được. Vui lòng thử lại.' }
        }
      }
      const found = store.accounts[key] ? normalize(store.accounts[key]) : key === DEMO_EMAIL ? demoAccount() : undefined
      if (!found || found.password !== password) return { error: 'Email hoặc mật khẩu không đúng.' }
      enterSession(found)
      return { hasProfile: !!found.profile }
    },
    register: async (name, email, password, remember) => {
      const key = email.trim().toLowerCase()
      if (USE_API) {
        try {
          const { user } = await savoryApi.register({ full_name: name.trim(), email: key, password, remember })
          return { hasProfile: await enterRealUser(user) }
        } catch (e) {
          return { error: e instanceof Error ? e.message : 'Không tạo được tài khoản. Vui lòng thử lại.' }
        }
      }
      if (store.accounts[key] || key === DEMO_EMAIL) return { error: 'Email này đã được đăng ký. Hãy chuyển sang Đăng nhập.' }
      enterSession(newAccount(key, password, name.trim() || key.split('@')[0]))
      return { hasProfile: false }
    },
    loginDemo,
    ensureDemo: () => {
      // Chỉ mở tài khoản demo khi chưa đăng nhập. Tài khoản thật chưa có hồ sơ (vừa đăng ký Gmail/Google)
      // bấm các nút nhảy bước trên máy tính thì vẫn giữ tài khoản của họ, không bị đổi sang demo.
      if (!account) loginDemo()
    },
    logout,
    deleteAccount: () => {
      // Xoá dữ liệu lưu trên máy này và đăng xuất (tài khoản Supabase vẫn giữ để đăng nhập lại).
      authEpoch++
      demoFallback = false
      if (USE_API) void savoryApi.logout().catch(() => {})
      syncedSessionRef.current = null
      setStore((s) => {
        const accounts = { ...s.accounts }
        if (s.sessionEmail) delete accounts[s.sessionEmail]
        return { accounts, sessionEmail: null }
      })
      resetSessionUi(null)
    },
    updateDisplayName: (name) => {
      const clean = name.trim()
      if (!clean) return
      patchAccount((a) => ({
        name: clean,
        profile: a.profile ? { ...a.profile, displayName: clean } : null,
      }))
    },

    profile,
    draft,
    updateDraft: (patch) => setDraft((d) => ({ ...d, ...patch })),
    onboardingStep,
    setOnboardingStep,
    startEditProfile: () => {
      setDraft(profile ? draftFromProfile(profile) : defaultDraft())
      setOnboardingStep(0)
    },
    completeOnboarding: () => {
      const base = account ?? newAccount(`khach-${Date.now()}@savory.vn`, '', 'Bạn')
      const next = profileFromDraft(draft, { id: profile?.id ?? `p_${Date.now()}`, displayName: base.name, email: base.email })
      syncedSessionRef.current = base.email
      setStore((s) => ({ accounts: { ...s.accounts, [base.email]: { ...base, profile: next, plan: null } }, sessionEmail: base.email }))
      setSelectedDay(firstCookDay(next))
      setPlanError('')
      setPlanStatus('loading')
      if (USE_API && base.email !== DEMO_EMAIL) {
        void ensureBackendSession()
          .then(() => savoryApi.saveProfile(toApiProfile(next)))
          .catch(() => {
            /* keep optimistic local profile if API is offline */
          })
      }
    },

    plan,
    planStatus,
    planError,
    regenerate: () => {
      setPlanError('')
      setPlanStatus('loading')
    },
    startGeneration: () => {
      if (!profile) return setPlanStatus('idle')
      // StrictMode / hiện lại màn chờ: mỗi lần chỉ một yêu cầu đang chạy.
      if (genActiveRef.current) return
      genActiveRef.current = true
      const run = ++genRunRef.current
      const live = () => genRunRef.current === run
      const t0 = Date.now()
      // Bước đầu (đọc hồ sơ) sáng ngay khi gửi yêu cầu — app đang lưu hồ sơ lên server trước khi AI chạy.
      const init = freshGen()
      setGenProgress({ ...init, startedAt: t0, steps: { ...init.steps, guard: { status: 'active', startAt: t0 } } })
      const onStep = (e: { step: PlanStepId; status: 'start' | 'done'; ms: number }) => {
        if (!live()) return
        setGenProgress((g) =>
          g && {
            ...g,
            steps: {
              ...g.steps,
              [e.step]:
                e.status === 'start'
                  ? { status: 'active', startMs: e.ms, startAt: g.steps[e.step].startAt ?? Date.now() }
                  : { ...g.steps[e.step], status: 'done', endMs: e.ms, endAt: Date.now() },
            },
          },
        )
      }
      const finish = (nextPlan: WeeklyPlan) => {
        genActiveRef.current = false
        if (!live()) return
        setGenProgress((g) =>
          g && {
            ...g,
            finishedAt: Date.now(),
            steps: Object.fromEntries(GEN_STEPS.map((k) => [k, { ...g.steps[k], status: 'done', endAt: g.steps[k].endAt ?? Date.now() }])) as Record<PlanStepId, GenStep>,
          },
        )
        window.setTimeout(() => {
          if (!live()) return
          patchAccount({ plan: nextPlan })
          setSelectedDay(firstCookDay(profile))
          setPlanStatus('idle')
          setGenProgress(null)
        }, GEN_DONE_HOLD_MS)
      }
      const fail = (msg: string) => {
        genActiveRef.current = false
        if (!live()) return
        setGenProgress(null)
        setPlanError(msg)
        setPlanStatus('error')
      }
      /** Không có API / API lỗi: tự lên thực đơn trên máy, vẫn báo từng bước với thời gian thật đo được. */
      const localPlan = () => {
        const ms = () => Date.now() - t0
        for (const k of GEN_STEPS.slice(0, 2)) {
          onStep({ step: k, status: 'start', ms: ms() })
          onStep({ step: k, status: 'done', ms: ms() })
        }
        onStep({ step: 'ai', status: 'start', ms: ms() })
        const p = generatePlan(profile, taste.ratings)
        onStep({ step: 'ai', status: 'done', ms: ms() })
        return p
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return fail('Không kết nối được tới Savory AI. Kiểm tra kết nối mạng rồi thử lại nhé.')
      }
      if (USE_API) {
        const apiProfile = toApiProfile(profile)
        const streamReq = isDemoSession
          ? savoryApi.generatePlanStream(
              {
                budget_vnd: profile.weeklyBudget,
                profile: apiProfile,
                locale: lang,
                ephemeral: true,
                ...(profile.cookDates?.length ? { cook_dates: profile.cookDates } : {}),
              },
              onStep,
            )
          : ensureBackendSession()
              .then(() => savoryApi.saveProfile(apiProfile))
              .then(() =>
                savoryApi.generatePlanStream(
                  { budget_vnd: profile.weeklyBudget, profile: apiProfile, locale: lang, ...(profile.cookDates?.length ? { cook_dates: profile.cookDates } : {}) },
                  onStep,
                ),
              )
        void streamReq
          .then(async (apiPlan) => {
            // Món thật trong DB (id UUID) chưa có trong 12 món mẫu: lấy chi tiết để các màn hiển thị đúng.
            await loadPlanRecipes(apiPlan)
            finish(fromApiWeeklyPlan(apiPlan, portionsOf(profile)))
          })
          .catch(() => {
            try {
              finish(localPlan())
            } catch {
              fail('Savory AI gặp sự cố khi lên thực đơn. Vui lòng thử lại sau ít phút.')
            }
          })
        return
      }
      try {
        finish(localPlan())
      } catch {
        fail('Savory AI gặp sự cố khi lên thực đơn. Vui lòng thử lại sau ít phút.')
      }
    },
    genProgress,
    planHistory,
    loadPlanHistory: async () => {
      const local = (): HistoryWeek[] => (plan ? [{ id: plan.id, weekStart: currentMondayIso(), active: true, plan }] : [])
      if (!useApiForSession) return setPlanHistory(local())
      try {
        await ensureBackendSession()
        const rows = await savoryApi.getPlanHistory()
        const weeks = rows.map((r) => ({
          id: r.plan_id,
          weekStart: r.week_start,
          active: r.status === 'active',
          plan: fromApiWeeklyPlan(r, profile ? portionsOf(profile) : 2),
          api: r as ApiWeeklyPlan,
        }))
        setPlanHistory(weeks.length ? weeks : local())
      } catch {
        setPlanHistory(local())
      }
    },
    loadWeekRecipes: async (weekId) => {
      const w = planHistory?.find((x) => x.id === weekId)
      if (!w?.api) return
      await loadPlanRecipes(w.api)
      // Báo các màn vẽ lại sau khi kho món có thêm chi tiết.
      setPlanHistory((h) => (h ? [...h] : h))
    },
    swapDay: async (day) => {
      if (!plan) return 0
      let n = 0
      for (const m of plan.meals.filter((x) => x.day === day)) {
        // eslint-disable-next-line no-await-in-loop
        if (await value.swap(m.id)) n++
      }
      return n
    },
    swap: async (mealId) => {
      if (!plan || !profile) return false
      const target = plan.meals.find((m) => m.id === mealId)
      if (useApiForSession && target && isValidUuid(plan.id)) {
        try {
          await ensureBackendSession()
          const updatedApiPlan = await savoryApi.swapMeal({
            plan_id: plan.id,
            day: target.day + 1,
            meal: SLOT_TO_API[target.slot],
            locale: lang,
          })
          await loadPlanRecipes(updatedApiPlan)
          const nextPlan = fromApiWeeklyPlan(updatedApiPlan, portionsOf(profile))
          const swappedMeal = nextPlan.meals.find((m) => m.day === target.day && m.slot === target.slot)
          patchAccount({ plan: nextPlan })
          return Boolean(swappedMeal && swappedMeal.recipeId !== target.recipeId)
        } catch {
          return false
        }
      }
      const next = swapMeal(plan, mealId, profile, taste.ratings)
      if (!next) return false
      patchAccount({ plan: next })
      return true
    },
    selectedDay,
    setSelectedDay,

    servingsTouched: Object.keys(servings).length > 0,
    servingsFor: (id) => servings[id] ?? (profile ? Math.max(1, Math.ceil(portionsOf(profile))) : recipeById(id).baseServings),
    setServings: (id, n) => setServingsMap((m) => ({ ...m, [id]: n })),
    taste,
    rate: (id, stars) => {
      const r = recipeById(id)
      patchAccount((a) => {
        const tagAffinity = { ...a.taste.tagAffinity }
        for (const tag of r.tags) tagAffinity[tag] = Math.max(-1, Math.min(1, (tagAffinity[tag] ?? 0.5) + (stars - 3) * 0.08))
        return { taste: { ...a.taste, ratings: { ...a.taste.ratings, [id]: stars }, tagAffinity } }
      })
      if (useApiForSession && isValidUuid(id)) {
        void ensureBackendSession()
          .then(() => savoryApi.submitRating({ recipe_id: id, stars }))
          .then(() => refreshTasteFromApi())
          .catch(() => {})
      }
    },
    submitFeedback: (id, reasonIds, text) => {
      const learned = FEEDBACK_REASONS.filter((x) => reasonIds.includes(x.id)).map((x) => (x.id === 'khong_hop' ? `Món giống “${recipeById(id).title}”` : x.trait))
      patchAccount((a) => {
        const tagAffinity = { ...a.taste.tagAffinity }
        for (const tag of recipeById(id).tags) tagAffinity[tag] = Math.max(-1, (tagAffinity[tag] ?? 0.5) - 0.15)
        return {
          taste: {
            ...a.taste,
            tagAffinity,
            traits: [...new Set([...a.taste.traits, ...learned])],
            feedback: { ...a.taste.feedback, [id]: { reasons: reasonIds, text: text.trim(), at: Date.now() } },
          },
        }
      })
      if (useApiForSession && isValidUuid(id)) {
        void ensureBackendSession()
          .then(() =>
            savoryApi.submitRating({
              recipe_id: id,
              stars: taste.ratings[id] ?? 3,
              comment: text.trim() || undefined,
              reasons: learned,
            }),
          )
          .then(() => refreshTasteFromApi())
          .catch(() => {})
      }
      return learned
    },
    saved: account?.saved ?? [],
    toggleSave: (id) => patchAccount((a) => ({ saved: a.saved.includes(id) ? a.saved.filter((x) => x !== id) : [...a.saved, id] })),

    cart,
    excluded,
    toggleItem: (itemId) => setExcluded((e) => (e.includes(itemId) ? e.filter((x) => x !== itemId) : [...e, itemId])),
    selectStore: setSelectedStore,
    cartTotal,
    order,
    orderError,
    createOrder: async () => {
      setOrderError('')
      try {
        const id = await createServerOrder()
        if (id) return id
      } catch (err) {
        // Giỏ thật mà API lỗi (vd. mất mạng): báo lỗi, vẫn cho đi tiếp bằng đơn cục bộ để demo không gãy.
        setOrderError(err instanceof Error ? err.message : 'Không tạo được đơn thanh toán.')
      }
      return createLocalOrder()
    },
    renewOrder: async () => {
      if (order?.server) {
        try {
          return await createServerOrder()
        } catch (err) {
          setOrderError(err instanceof Error ? err.message : 'Không tạo lại được mã thanh toán.')
          return null
        }
      }
      patchAccount((a) => (a.order ? { order: { ...a.order, createdAt: Date.now(), transferCode: randomCode() } } : {}))
      return order?.id ?? null
    },
    markPaid: async () => {
      if (order?.server) {
        try {
          patchAccount({ order: fromApiOrder(await savoryApi.simulatePayment(order.id)) })
          setOrderError('')
          void refreshWallet()
        } catch (err) {
          setOrderError(err instanceof Error ? err.message : 'Không giả lập được thanh toán.')
        }
        return
      }
      patchAccount((a) => (a.order ? { order: { ...a.order, status: 'paid', paidAt: Date.now() } } : {}))
    },
    syncOrder: async () => {
      if (!order?.server) return
      try {
        const next = fromApiOrder(await savoryApi.getOrderStatus(order.id))
        if (next.status !== order.status || next.deliveryStatus !== order.deliveryStatus) {
          patchAccount({ order: next })
          if (next.status === 'paid' && order.status === 'pending') void refreshWallet()
        }
      } catch {
        /* mạng chập chờn: lần poll sau thử lại */
      }
    },

    weekBudget: shownBudget,
    spent,
    remaining,
    wallet: serverWallet
      ? { ...(account?.wallet ?? emptyWallet), savingsBalance: serverWallet.savings, transactions: serverWallet.transactions }
      : (account?.wallet ?? emptyWallet),
    weekTransferred: serverWallet ? serverWallet.transferredThisWeek && serverWallet.remaining <= 0 : (account?.weekTransferred ?? false),
    refreshWallet,
    walletError,
    updateSavingsGoal: (goalName, goalAmount) =>
      patchAccount((a) => ({
        wallet: {
          ...a.wallet,
          goalName: goalName.trim(),
          goalAmount: Math.max(0, Math.round(goalAmount)),
        },
      })),
    transferSavings: async () => {
      setWalletError('')
      if (serverWallet) {
        const amount = Math.max(0, serverWallet.remaining)
        if (amount <= 0) return
        try {
          setServerWallet(fromApiWallet(await savoryApi.transferSavings(amount)))
          patchAccount((a) => ({ wallet: { ...a.wallet, streakWeeks: a.wallet.streakWeeks + 1 } }))
        } catch (err) {
          setWalletError(err instanceof Error ? err.message : 'Không ghi được vào sổ tiết kiệm.')
        }
        return
      }
      const amount = Math.max(0, weekBudget - localSpent)
      if (amount <= 0) return
      patchAccount((a) => ({
        weekTransferred: true,
        wallet: {
          ...a.wallet,
          savingsBalance: a.wallet.savingsBalance + amount,
          streakWeeks: a.wallet.streakWeeks + 1,
          transactions: [{ id: `t${Date.now()}`, label: 'Dư ngân sách tuần 30/11', date: 'Hôm nay', amount, kind: 'tiet_kiem' }, ...a.wallet.transactions],
        },
      }))
    },
    startNewWeek: (mode) => {
      patchAccount({
        plan: null,
        order: null,
        weekTransferred: false,
        weekKey: currentIsoWeekKey(),
      })
      setExcluded([])
      setSelectedDay(firstCookDay(profile))
      setPlanError('')
      if (mode === 'edit') {
        setDraft(profile ? draftFromProfile(profile) : defaultDraft())
        setOnboardingStep(0)
        setPlanStatus('idle')
      } else {
        setPlanStatus('loading')
      }
    },
    reset: () => {
      loginDemo()
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppStoreProvider')
  return v
}
