'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Cart, Order, Profile, StoreId, TasteProfile, Wallet, WeeklyPlan } from '@/lib/types'
import { FEEDBACK_REASONS, cartItems, defaultProfile, defaultTaste, defaultWallet, findRecipe, recipeById, storeTotal, stores } from '@/data/mock'
import { buildDemoPlan, generatePlan, portionsOf, swapMeal } from '@/lib/planner'
import { defaultDraft, draftFromProfile, profileFromDraft, type OnboardingDraft } from '@/lib/draft'
import { savoryApi } from '@/lib/api/client'
import { fromApiRecipe, fromApiWeeklyPlan, toApiProfile } from '@/lib/api/mappers'
import { registerApiRecipes } from '@/lib/api/recipeRegistry'
import type { ApiWeeklyPlan } from '@/lib/api/contracts'

const USE_API = process.env.NEXT_PUBLIC_USE_API !== 'false'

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
  login: (email: string, password: string) => AuthResult
  register: (name: string, email: string, password: string) => AuthResult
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
  finishGeneration: () => void
  swap: (mealId: string) => boolean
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
  createOrder: () => string
  renewOrder: () => void
  markPaid: () => void

  weekBudget: number
  spent: number
  wallet: Wallet
  weekTransferred: boolean
  transferSavings: () => void
  /** Reset weekly order/plan/cart for a brand-new week while preserving savings balance & learned AI taste profile. */
  startNewWeek: (mode: 'edit' | 'quick') => void
  reset: () => void
}

const STORAGE_KEY = 'savory:v2'
const DEMO_EMAIL = defaultProfile.email
const emptyTaste: TasteProfile = { ratings: {}, tagAffinity: {}, traits: [], feedback: {} }

function currentIsoWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

interface Persisted {
  accounts: Record<string, Account>
  sessionEmail: string | null
}

function load(): Persisted {
  if (typeof window === 'undefined') return { accounts: {}, sessionEmail: null }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Persisted
  } catch {
    /* ignore corrupt storage */
  }
  return { accounts: {}, sessionEmail: null }
}

/** Fill fields added in later versions & auto-rollover weekly state when a new calendar week starts. */
const normalize = (a: Partial<Account> & Pick<Account, 'email'>): Account => {
  const thisWeek = currentIsoWeekKey()
  const rolledOver = Boolean(a.weekKey && a.weekKey !== thisWeek)
  return {
    password: '',
    name: a.email.split('@')[0],
    profile: null,
    plan: null,
    saved: [],
    wallet: defaultWallet,
    weekTransferred: false,
    order: null,
    ...a,
    weekKey: thisWeek,
    // If real calendar week rolled over to a new Monday, reset weekly cycle while keeping savings & taste!
    ...(rolledOver ? { plan: null, order: null, weekTransferred: false } : {}),
    taste: { ...emptyTaste, ...a.taste },
  }
}

const newAccount = (email: string, password: string, name: string): Account =>
  normalize({ email, password, name, wallet: { ...defaultWallet, savingsBalance: 0, streakWeeks: 0, transactions: [] } })

const demoAccount = (): Account =>
  normalize({
    email: DEMO_EMAIL,
    password: 'savory2026',
    name: defaultProfile.displayName,
    profile: defaultProfile,
    plan: buildDemoPlan(defaultProfile, defaultTaste.ratings),
    taste: defaultTaste,
  })

const firstCookDay = (p: Profile | null) => (p && p.cookDays.length ? Math.min(...p.cookDays) : 0)
const randomCode = () => 'SV' + Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')

const Ctx = createContext<AppState | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Persisted>({ accounts: {}, sessionEmail: null })
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    setStore(load())
    setHydrated(true)
  }, [])
  const raw = store.sessionEmail ? store.accounts[store.sessionEmail] : undefined
  const account = raw ? normalize(raw) : null
  const profile = account?.profile ?? null
  const plan = account?.plan ?? null
  const taste = account?.taste ?? emptyTaste

  const [draft, setDraft] = useState<OnboardingDraft>(() => (profile ? draftFromProfile(profile) : defaultDraft()))
  const [onboardingStep, setOnboardingStep] = useState(0)
  const [planStatus, setPlanStatus] = useState<PlanStatus>('idle')
  const [planError, setPlanError] = useState('')
  const [selectedDay, setSelectedDay] = useState(() => firstCookDay(profile))
  const [servings, setServingsMap] = useState<Record<string, number>>({})
  const [selectedStore, setSelectedStore] = useState<StoreId>('bhx')
  const [excluded, setExcluded] = useState<string[]>([])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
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
    setSelectedStore('bhx')
    setExcluded([])
  }

  const enterSession = (acc: Account) => {
    setStore((s) => ({ accounts: { ...s.accounts, [acc.email]: acc }, sessionEmail: acc.email }))
    resetSessionUi(acc.profile)
  }

  const loginDemo = () => {
    // Mở phiên Supabase của tài khoản demo (cookie) để các lệnh gọi /api/* chạy trên dữ liệu thật.
    if (USE_API) void savoryApi.loginDemo().catch(() => {})
    enterSession(store.accounts[DEMO_EMAIL] ? normalize(store.accounts[DEMO_EMAIL]) : demoAccount())
  }
  const logout = () => {
    setStore((s) => ({ ...s, sessionEmail: null }))
    resetSessionUi(null)
  }

  const cart: Cart = { items: cartItems, stores, selectedStore }
  const cartTotal = storeTotal(cartItems, selectedStore, excluded)
  const order = account?.order ?? null
  const weekBudget = plan?.budget ?? profile?.weeklyBudget ?? defaultProfile.weeklyBudget
  const spent = order?.status === 'paid' ? order.total : cartTotal

  const value: AppState = {
    session: account ? { email: account.email, name: account.name } : null,
    login: (email, password) => {
      const key = email.trim().toLowerCase()
      const found = store.accounts[key] ? normalize(store.accounts[key]) : key === DEMO_EMAIL ? demoAccount() : undefined
      if (!found || found.password !== password) return { error: 'Email hoặc mật khẩu không đúng.' }
      enterSession(found)
      return { hasProfile: !!found.profile }
    },
    register: (name, email, password) => {
      const key = email.trim().toLowerCase()
      if (store.accounts[key] || key === DEMO_EMAIL) return { error: 'Email này đã được đăng ký. Hãy chuyển sang Đăng nhập.' }
      enterSession(newAccount(key, password, name.trim() || key.split('@')[0]))
      return { hasProfile: false }
    },
    loginDemo,
    ensureDemo: () => {
      if (!profile) loginDemo()
    },
    logout,
    deleteAccount: () => {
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
      setStore((s) => ({ accounts: { ...s.accounts, [base.email]: { ...base, profile: next, plan: null } }, sessionEmail: base.email }))
      setSelectedDay(firstCookDay(next))
      setPlanError('')
      setPlanStatus('loading')
      if (USE_API) {
        void savoryApi.saveProfile(toApiProfile(next)).catch(() => {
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
    finishGeneration: () => {
      if (!profile) return setPlanStatus('idle')
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setPlanError('Không kết nối được tới Savory AI. Kiểm tra kết nối mạng rồi thử lại nhé.')
        return setPlanStatus('error')
      }
      if (USE_API) {
        void savoryApi
          .generatePlan({ budget_vnd: profile.weeklyBudget, profile: toApiProfile(profile) })
          .then(async (apiPlan) => {
            // Món thật trong DB (id UUID) chưa có trong 12 món mẫu: lấy chi tiết để các màn hiển thị đúng.
            await loadPlanRecipes(apiPlan)
            return apiPlan
          })
          .then((apiPlan) => {
            patchAccount({ plan: fromApiWeeklyPlan(apiPlan, portionsOf(profile)) })
            setSelectedDay(firstCookDay(profile))
            setPlanStatus('idle')
          })
          .catch(() => {
            try {
              patchAccount({ plan: generatePlan(profile, taste.ratings) })
              setSelectedDay(firstCookDay(profile))
              setPlanStatus('idle')
            } catch {
              setPlanError('Savory AI gặp sự cố khi lên thực đơn. Vui lòng thử lại sau ít phút.')
              setPlanStatus('error')
            }
          })
        return
      }
      try {
        patchAccount({ plan: generatePlan(profile, taste.ratings) })
        setSelectedDay(firstCookDay(profile))
        setPlanStatus('idle')
      } catch {
        setPlanError('Savory AI gặp sự cố khi lên thực đơn. Vui lòng thử lại sau ít phút.')
        setPlanStatus('error')
      }
    },
    swap: (mealId) => {
      if (!plan || !profile) return false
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
      if (USE_API) {
        void savoryApi.submitRating({ recipe_id: id, stars }).catch(() => {})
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
      if (USE_API) {
        void savoryApi
          .submitRating({
            recipe_id: id,
            stars: taste.ratings[id] ?? 3,
            comment: text.trim() || undefined,
            reasons: learned,
          })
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
    createOrder: () => {
      const id = `DH${Date.now().toString(36).toUpperCase().slice(-6)}`
      const next: Order = {
        id,
        storeId: selectedStore,
        total: cartTotal,
        itemCount: cartItems.length - excluded.length,
        transferCode: randomCode(),
        createdAt: Date.now(),
        status: 'pending',
      }
      if (account) patchAccount({ order: next })
      else enterSession({ ...demoAccount(), order: next })
      return id
    },
    renewOrder: () => patchAccount((a) => (a.order ? { order: { ...a.order, createdAt: Date.now(), transferCode: randomCode() } } : {})),
    markPaid: () => patchAccount((a) => (a.order ? { order: { ...a.order, status: 'paid', paidAt: Date.now() } } : {})),

    weekBudget,
    spent,
    wallet: account?.wallet ?? defaultWallet,
    weekTransferred: account?.weekTransferred ?? false,
    transferSavings: () => {
      const amount = Math.max(0, weekBudget - spent)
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
      if (USE_API) {
        void savoryApi.transferSavings(amount).catch(() => {})
      }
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
      setStore((s) => ({ accounts: { ...s.accounts, [DEMO_EMAIL]: demoAccount() }, sessionEmail: DEMO_EMAIL }))
      resetSessionUi(defaultProfile)
      setSelectedDay(0)
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppStoreProvider')
  return v
}
