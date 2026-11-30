'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { SearchX, UtensilsCrossed } from 'lucide-react'
import type { Profile } from '@/lib/types'
import { findRecipe, recipes, stores } from '@/data/mock'
import { listApiRecipes, registerApiRecipes } from '@/lib/api/recipeRegistry'
import { savoryApi } from '@/lib/api/client'
import { fromApiRecipe } from '@/lib/api/mappers'
import { aiStepsFor } from '@/lib/planner'
import { budgetError, draftCounts } from '@/lib/draft'
import { useApp } from '@/state/AppStore'
import { Button, Empty, ErrorBox } from '@/components/ui'
import { AuthScreen } from '@/screens/Auth'
import { FamilyStep, KitchenBudgetStep, OnboardingShell, PantryStep, ScheduleStep, TasteStep } from '@/screens/onboarding'
import { AiLoadingScreen } from '@/screens/AiLoading'
import { PLAN_TOUR, useGuide } from '@/components/guide/Guide'
import { SavingsGoalSheet } from '@/components/guide/SavingsGoalSheet'
import { PlanScreen, ProfileMenu } from '@/screens/Plan'
import { RecipeScreen } from '@/screens/Recipe'
import { RecipesListScreen, type RecipeFilter } from '@/screens/RecipesList'
import { CartScreen } from '@/screens/Cart'
import { WalletScreen } from '@/screens/Wallet'
import { PaymentScreen } from '@/screens/Payment'
import { ProfileScreen } from '@/screens/Profile'
import { AppHeader } from '@/screens/parts'
import { AppViewport } from './PhoneFrame'
import { TabBar } from './TabBar'
import { useMediaQuery } from './useMedia'

/**
 * Màn tab cần tài khoản (đánh giá, món đã lưu, sổ cái). Chưa đăng nhập hoặc phiên đã hết
 * → về màn Đăng nhập (ở đó vẫn có nút "Dùng thử nhanh"). Chờ kiểm tra phiên xong mới quyết định,
 * để người dùng đã "Ghi nhớ đăng nhập" không bị đẩy ra ngoài lúc trang vừa tải.
 */
function useDemoFallback() {
  const router = useRouter()
  const { session, authReady } = useApp()
  useEffect(() => {
    if (authReady && !session) router.replace('/workspace')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, session])
}

const USE_API = process.env.NEXT_PUBLIC_USE_API !== 'false'

/**
 * Đọc kết quả quay về từ Google một lần rồi xoá khỏi URL. Giữ lại vài giây vì trang đăng nhập
 * có thể được dựng lại ngay sau khi tải (bố cục máy tính/điện thoại), lúc đó URL đã sạch.
 */
let oauthReturn: { ok: boolean; error: boolean; at: number } | null = null
function takeOauthReturn() {
  if (oauthReturn && Date.now() - oauthReturn.at < 5000) return oauthReturn
  const params = new URLSearchParams(window.location.search)
  oauthReturn = { ok: params.has('oauth'), error: params.has('auth_error'), at: Date.now() }
  if (params.has('oauth') || params.has('auth_error')) window.history.replaceState(null, '', window.location.pathname)
  return oauthReturn
}

/** Hỏi Supabase xem nhà cung cấp Google đã bật chưa (endpoint công khai, chỉ cần anon key). */
async function googleAuthEnabled(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!USE_API || !url || !key) return false
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
    const data = (await res.json()) as { external?: { google?: boolean } }
    return data.external?.google === true
  } catch {
    return false
  }
}

async function startGoogleLogin(remember: boolean): Promise<string | null> {
  try {
    const { createClient } = await import('@/lib/supabase/client')
    const callback = `${window.location.origin}/auth/callback?next=/workspace${remember ? '' : '&remember=0'}`
    const { error } = await createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback } })
    return error ? 'Chưa mở được đăng nhập Google. Vui lòng thử lại hoặc dùng email.' : null
  } catch {
    return 'Chưa mở được đăng nhập Google. Vui lòng thử lại hoặc dùng email.'
  }
}

export function AuthPage() {
  const router = useRouter()
  const { session, profile, login, register, loginDemo, authReady } = useApp()
  const leftRef = useRef(false)
  // Đang gửi form: chờ hồ sơ tải xong rồi go() tự chuyển trang, để không lỡ vào nhầm Onboarding.
  const submittingRef = useRef(false)
  const go = (hasProfile: boolean) => {
    leftRef.current = true
    router.replace(hasProfile ? '/workspace/plan' : '/workspace/onboarding')
  }
  const [oauthError, setOauthError] = useState('')
  const [googleReady, setGoogleReady] = useState(false)
  useEffect(() => {
    void googleAuthEnabled().then(setGoogleReady)
  }, [])

  // Quay về từ Google (/auth/callback gắn ?oauth=1 hoặc ?auth_error=google).
  useEffect(() => {
    const r = takeOauthReturn()
    if (r.error) setOauthError('Đăng nhập Google chưa thành công. Vui lòng thử lại hoặc dùng email.')
  }, [])
  // Đã có phiên (vừa quay về từ Google, hoặc đã "Ghi nhớ đăng nhập" từ lần trước): vào thẳng app,
  // không bắt người dùng nhìn lại màn đăng nhập.
  useEffect(() => {
    if (!authReady || !session || leftRef.current || submittingRef.current) return
    leftRef.current = true
    router.replace(profile ? '/workspace/plan' : '/workspace/onboarding')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, session])

  return (
    <AppViewport>
      <AuthScreen
        session={session}
        initialError={oauthError}
        onContinue={() => go(!!profile)}
        onLogin={async (email, pw, remember) => {
          submittingRef.current = true
          const r = await login(email, pw, remember).finally(() => (submittingRef.current = false))
          if ('error' in r) return r.error
          go(r.hasProfile)
          return null
        }}
        onRegister={async (name, email, pw, remember) => {
          submittingRef.current = true
          const r = await register(name, email, pw, remember).finally(() => (submittingRef.current = false))
          if ('error' in r) return r.error
          go(r.hasProfile)
          return null
        }}
        onGoogle={googleReady ? startGoogleLogin : undefined}
        onDemo={() => {
          loginDemo()
          go(true)
        }}
      />
    </AppViewport>
  )
}

const ONBOARDING_COPY = [
  { title: 'Nhà bạn có bao nhiêu người ăn?', subtitle: 'Người lớn tính 1 suất, trẻ em 0,5 suất mỗi bữa.' },
  { title: 'Lịch nấu ăn trong tuần', subtitle: 'Chọn những bữa và ngày bạn muốn tự nấu ở nhà.' },
  { title: 'Khẩu vị & dị ứng thực phẩm', subtitle: 'Dị ứng bị chặn tuyệt đối. Món không thích sẽ được hạn chế.' },
  { title: 'Đồ đang có sẵn ở nhà', subtitle: 'Savory ưu tiên món tận dụng đồ có sẵn để bạn đỡ tốn tiền.' },
  { title: 'Thiết bị bếp & ngân sách tuần', subtitle: 'Savory chỉ gợi ý món nấu được bằng dụng cụ bạn có, trong số tiền bạn đặt.' },
]

export function OnboardingPage() {
  const router = useRouter()
  const { draft, updateDraft, onboardingStep: step, setOnboardingStep, completeOnboarding, profile, plan } = useApp()
  const copy = ONBOARDING_COPY[step]
  const { total, meals } = draftCounts(draft)
  const next = () => setOnboardingStep(Math.min(4, step + 1))
  const last = step === 4
  const disabled = (step === 0 && total === 0) || (step === 1 && meals === 0) || (last && !!budgetError(draft.budget))

  return (
    <AppViewport key={step}>
      <OnboardingShell
        step={step}
        title={copy.title}
        subtitle={copy.subtitle}
        ctaLabel={last ? (profile ? 'Lưu hồ sơ & lên lại thực đơn' : 'Hoàn tất & Lên kế hoạch tuần') : 'Tiếp tục'}
        ctaDisabled={disabled}
        onBack={() => (step > 0 ? setOnboardingStep(step - 1) : router.push(profile && plan ? '/workspace/plan' : '/workspace'))}
        onSkip={step === 3 ? next : undefined}
        onNext={() => {
          if (!last) return next()
          completeOnboarding()
          setOnboardingStep(0)
          router.push('/workspace/plan')
        }}
      >
        {step === 0 && <FamilyStep draft={draft} update={updateDraft} onSkip={next} />}
        {step === 1 && <ScheduleStep draft={draft} update={updateDraft} />}
        {step === 2 && <TasteStep draft={draft} update={updateDraft} />}
        {step === 3 && <PantryStep draft={draft} update={updateDraft} />}
        {step === 4 && <KitchenBudgetStep draft={draft} update={updateDraft} />}
      </OnboardingShell>
    </AppViewport>
  )
}

/** Màn chờ: gọi AI ngay khi hiện, đồng hồ và các bước chạy theo tiến độ thật server báo về. */
function GeneratingView({ profile }: { profile: Profile }) {
  const { startGeneration, genProgress } = useApp()
  const startRef = useRef(startGeneration)
  startRef.current = startGeneration
  useEffect(() => {
    startRef.current()
  }, [])
  return <AiLoadingScreen progress={genProgress} mealCount={profile.mealSlots.length * profile.cookDays.length} />
}

/** Mỗi tài khoản chỉ tự chạy tutorial và hỏi mục tiêu tiết kiệm một lần (lưu trên máy). */
const tourKey = (email: string) => `savory:tour-done:${email}`
const goalKey = (email: string) => `savory:goal-asked:${email}`
const readFlag = (k: string) => {
  try {
    return localStorage.getItem(k) === '1'
  } catch {
    return true
  }
}
const writeFlag = (k: string) => {
  try {
    localStorage.setItem(k, '1')
  } catch {
    /* storage disabled */
  }
}

/** Jump-controller entry: re-run the AI generation, then land on the plan. */
export function LoadingPage() {
  const router = useRouter()
  const { profile, regenerate } = useApp()
  useEffect(() => {
    if (profile) regenerate()
    router.replace('/workspace/plan')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}

export function PlanPage() {
  useDemoFallback()
  const router = useRouter()
  const desktop = useMediaQuery('(min-width: 768px)')
  const app = useApp()
  const { plan, profile, planStatus, planError, session } = app
  const guide = useGuide()
  const [askGoal, setAskGoal] = useState(false)

  // Người mới: thực đơn đầu tiên hiện ra → tutorial soi sáng từng nút, xong (hoặc bỏ qua) → hỏi mục tiêu tiết kiệm.
  const email = session?.email
  const ready = !!(email && profile && plan && plan.meals.length > 0 && planStatus === 'idle')
  useEffect(() => {
    if (!ready || !email || readFlag(tourKey(email))) return
    const id = window.setTimeout(() => {
      writeFlag(tourKey(email))
      guide.startTour(PLAN_TOUR, () => {
        if (!readFlag(goalKey(email))) setAskGoal(true)
      })
    }, 700)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, email])

  const goalSheet = askGoal && email && (
    <SavingsGoalSheet
      initialAmount={app.wallet.goalAmount}
      initialName={app.wallet.goalName}
      weeklySurplus={Math.max(0, plan?.savings ?? 0)}
      onSave={(name, amount) => {
        app.updateSavingsGoal(name, amount)
        writeFlag(goalKey(email))
        setAskGoal(false)
      }}
      onLater={() => {
        writeFlag(goalKey(email))
        setAskGoal(false)
      }}
    />
  )

  if (profile && planStatus === 'loading') {
    return (
      <AppViewport>
        <GeneratingView profile={profile} />
      </AppViewport>
    )
  }

  const menu = profile && (
    <ProfileMenu
      name={session?.name ?? profile.displayName}
      onEdit={() => router.push('/workspace/profile')}
      onRegenerate={app.regenerate}
      onLogout={() => {
        app.logout()
        router.push('/workspace')
      }}
    />
  )

  let body
  if (!profile) {
    body = (
      <Empty
        icon={UtensilsCrossed}
        title="Chưa có hồ sơ gia đình"
        description="Khai báo 5 bước để Savory AI lên thực đơn đúng khẩu vị và ngân sách của nhà bạn."
        action={<Button to="/workspace/onboarding">Bắt đầu khai báo</Button>}
      />
    )
  } else if (planStatus === 'error') {
    body = (
      <div className="px-5">
        <ErrorBox title="Chưa tạo được thực đơn" message={planError} onRetry={app.regenerate} />
      </div>
    )
  } else if (!plan) {
    body = (
      <Empty
        icon={UtensilsCrossed}
        title="Chưa có thực đơn tuần này"
        description="Hồ sơ đã sẵn sàng. Để Savory AI ghép thực đơn 7 ngày cho cả nhà nhé."
        action={<Button onClick={app.regenerate}>Tạo thực đơn với Savory AI</Button>}
      />
    )
  } else if (plan.meals.length === 0) {
    body = (
      <Empty
        icon={SearchX}
        title="Chưa tìm được món phù hợp"
        description="Bộ lọc dị ứng và chế độ ăn đang loại hết các món. Hãy nới bớt lựa chọn ở bước khẩu vị."
        action={
          <Button
            onClick={() => {
              app.setOnboardingStep(2)
              router.push('/workspace/onboarding')
            }}
          >
            Chỉnh khẩu vị
          </Button>
        }
      />
    )
  }

  return (
    <AppViewport bottom={<TabBar />}>
      {goalSheet}
      {body || !plan || !profile ? (
        <>
          <AppHeader eyebrow="Savory AI" title="Thực đơn tuần này" right={menu} />
          {body}
        </>
      ) : (
        <PlanScreen
          plan={plan}
          profile={profile}
          selectedDay={app.selectedDay}
          onSelectDay={app.setSelectedDay}
          onOpenRecipe={(id) => router.push(`/workspace/recipe/${id}`)}
          ratings={app.taste.ratings}
          traits={app.taste.traits}
          tasteProfile={app.taste}
          onRate={app.rate}
          onSwap={app.swap}
          onCreateCart={() => router.push('/workspace/cart')}
          onChangePlan={() => {
            app.startEditProfile()
            router.push('/workspace/onboarding')
          }}
          headerRight={menu}
        />
      )}
    </AppViewport>
  )
}

export function RecipesPage() {
  useDemoFallback()
  const router = useRouter()
  const { saved, plan, profile } = useApp()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<RecipeFilter>('all')
  const planIds = [...new Set((plan?.meals ?? []).map((m) => m.recipeId))]
  return (
    <AppViewport bottom={<TabBar />}>
      <RecipesListScreen
        recipes={[...listApiRecipes().filter((r) => planIds.includes(r.id) || saved.includes(r.id)), ...recipes]}
        pantry={profile?.pantry ?? []}
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        saved={saved}
        planIds={planIds}
        onOpenRecipe={(id) => router.push(`/workspace/recipe/${id}`)}
      />
    </AppViewport>
  )
}

export function RecipeDetailPage() {
  useDemoFallback()
  const params = useParams<{ id: string }>()
  const id = params?.id ?? ''
  const router = useRouter()
  const { servingsFor, setServings, taste, rate, saved, toggleSave, submitFeedback } = useApp()
  const [, setLoadedTick] = useState(0)
  const [loadFailed, setLoadFailed] = useState(false)
  const recipe = findRecipe(id)
  // Món thật trong DB (id UUID) mở bằng link trực tiếp: lấy từ API rồi đưa vào kho món.
  useEffect(() => {
    if (recipe || !id) return
    let alive = true
    savoryApi
      .getRecipe(id)
      .then((r) => {
        registerApiRecipes([fromApiRecipe(r)])
        if (alive) setLoadedTick((n) => n + 1)
      })
      .catch(() => {
        if (alive) setLoadFailed(true)
      })
    return () => {
      alive = false
    }
  }, [id, recipe])
  if (!recipe && !loadFailed) {
    return (
      <AppViewport bottom={<TabBar />}>
        <AppHeader title="Công thức" />
        <div className="px-5 py-10 text-center text-sm text-[#191A18]/60">Đang tải công thức…</div>
      </AppViewport>
    )
  }
  if (!recipe) {
    return (
      <AppViewport bottom={<TabBar />}>
        <AppHeader title="Công thức" />
        <div className="px-5">
          <ErrorBox title="Không tìm thấy công thức" message="Món này không còn trong thư viện của Savory." onRetry={() => router.push('/workspace/recipes')} />
        </div>
      </AppViewport>
    )
  }
  return (
    <AppViewport key={recipe.id} bottom={<TabBar />}>
      <RecipeScreen
        recipe={recipe}
        servings={servingsFor(recipe.id)}
        onServings={(n) => setServings(recipe.id, n)}
        rating={taste.ratings[recipe.id] ?? 0}
        onRate={(n) => rate(recipe.id, n)}
        saved={saved.includes(recipe.id)}
        onToggleSave={() => toggleSave(recipe.id)}
        onSubmitFeedback={(reasons, text) => submitFeedback(recipe.id, reasons, text)}
        onBack={() => (window.history.length > 1 ? router.back() : router.push('/workspace/recipes'))}
      />
    </AppViewport>
  )
}

export function CartPage() {
  useDemoFallback()
  const router = useRouter()
  const { cart, excluded, toggleItem, selectStore, weekBudget, plan, createOrder, order } = useApp()
  const checkingOut = useRef(false)
  return (
    <AppViewport bottom={<TabBar />}>
      <CartScreen
        cart={cart}
        excluded={excluded}
        onToggleItem={toggleItem}
        onSelectStore={selectStore}
        budget={weekBudget}
        mealCount={plan?.meals.length ?? 14}
        onCheckout={() => {
          if (checkingOut.current) return // chặn bấm 2 lần tạo 2 đơn
          checkingOut.current = true
          void createOrder()
            .then((id) => router.push(`/workspace/pay/${id}`))
            .finally(() => {
              checkingOut.current = false
            })
        }}
        onBack={() => router.push('/workspace/plan')}
        pendingOrder={order?.status === 'pending' ? order : null}
        onResumeOrder={() => order && router.push(`/workspace/pay/${order.id}`)}
      />
    </AppViewport>
  )
}

export function PayPage() {
  const params = useParams<{ orderId: string }>()
  const orderId = params?.orderId ?? ''
  const router = useRouter()
  const { order, markPaid, renewOrder, syncOrder, orderError } = useApp()
  // Đơn thật: hỏi trạng thái mỗi 3 giây (webhook SePay xác nhận ở server), dừng khi đã giao.
  const polling = !!order?.server && order.id === orderId && order.deliveryStatus !== 'delivered'
  const syncRef = useRef(syncOrder)
  syncRef.current = syncOrder
  useEffect(() => {
    if (!polling) return
    const t = setInterval(() => void syncRef.current(), 3000)
    return () => clearInterval(t)
  }, [polling])
  if (!order || order.id !== orderId) {
    return (
      <AppViewport bottom={<TabBar />}>
        <AppHeader title="Thanh toán" onBack={() => router.push('/workspace/cart')} backLabel="Quay lại Giỏ hàng" />
        <div className="px-5">
          <ErrorBox title="Không tìm thấy đơn hàng" message="Đơn này đã hết hạn hoặc không thuộc tài khoản của bạn. Hãy tạo lại từ giỏ hàng." onRetry={() => router.push('/workspace/cart')} />
        </div>
      </AppViewport>
    )
  }
  return (
    <AppViewport bottom={<TabBar />}>
      <PaymentScreen
        order={order}
        store={stores.find((s) => s.id === order.storeId)!}
        error={orderError}
        onBack={() => router.push('/workspace/cart')}
        onSimulatePaid={() => void markPaid()}
        onRenew={() => {
          void renewOrder().then((id) => {
            if (id && id !== order.id) router.replace(`/workspace/pay/${id}`)
          })
        }}
        onWallet={() => router.push('/workspace/wallet')}
        onPlan={() => router.push('/workspace/plan')}
      />
    </AppViewport>
  )
}

export function WalletPage() {
  useDemoFallback()
  const router = useRouter()
  const { wallet, weekBudget, spent, remaining, weekTransferred, transferSavings, updateSavingsGoal, refreshWallet, walletError, startNewWeek, session, logout, deleteAccount } = useApp()
  const [ui, setUi] = useState<'idle' | 'confirm' | 'moving'>('idle')
  // Ví thật: đọc sổ cái mỗi lần mở màn Ví.
  useEffect(() => {
    void refreshWallet()
  }, [refreshWallet, session?.email])
  return (
    <AppViewport bottom={<TabBar />}>
      <WalletScreen
        wallet={wallet}
        weekBudget={weekBudget}
        spent={spent}
        remaining={remaining}
        error={walletError}
        transfer={weekTransferred ? 'done' : ui}
        onRequestTransfer={() => setUi('confirm')}
        onConfirmTransfer={() => {
          // Người dùng đã bấm xác nhận: ghi sổ (thật hoặc cục bộ) rồi mới đóng hộp xác nhận.
          setUi('moving')
          void transferSavings().finally(() => setUi('idle'))
        }}
        onCancelTransfer={() => setUi('idle')}
        account={session ?? undefined}
        onLogout={() => {
          logout()
          router.push('/workspace')
        }}
        onDeleteData={() => {
          deleteAccount()
          router.push('/workspace')
        }}
        onEditProfile={() => router.push('/workspace/profile')}
        onUpdateGoal={updateSavingsGoal}
        onStartNewWeek={(mode) => {
          startNewWeek(mode)
          router.push(mode === 'edit' ? '/workspace/onboarding' : '/workspace/plan')
        }}
      />
    </AppViewport>
  )
}

export function ProfilePage() {
  useDemoFallback()
  const router = useRouter()
  const app = useApp()
  const { session, profile, taste, saved, wallet } = app

  if (!session) return null

  return (
    <AppViewport bottom={<TabBar />}>
      <ProfileScreen
        session={session}
        profile={profile}
        taste={taste}
        savedCount={saved.length}
        wallet={wallet}
        onUpdateName={app.updateDisplayName}
        onEditProfile={() => {
          app.startEditProfile()
          router.push('/workspace/onboarding')
        }}
        onRegeneratePlan={() => {
          app.regenerate()
          router.push('/workspace/plan')
        }}
        onOpenSaved={() => router.push('/workspace/recipes')}
        onResetDemo={app.reset}
        onLogout={() => {
          app.logout()
          router.push('/workspace')
        }}
        onDeleteAccount={() => {
          app.deleteAccount()
          router.push('/workspace')
        }}
      />
    </AppViewport>
  )
}
