'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  PiggyBank,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Store,
} from 'lucide-react'
import type { Order, StoreId, Wallet } from '@/lib/types'
import { defaultCart, defaultProfile, defaultTaste, defaultWallet, recipeById, stores } from '@/data/mock'
import { aiStepsFor, weeklyPlan } from '@/lib/planner'
import { defaultDraft, nutritionDefaults } from '@/lib/draft'
import { FamilyStep, KitchenBudgetStep, OnboardingShell, TasteStep } from '@/screens/onboarding'
import { AiLoadingScreen } from '@/screens/AiLoading'
import { PlanScreen } from '@/screens/Plan'
import { RecipeScreen } from '@/screens/Recipe'
import { CartScreen } from '@/screens/Cart'
import { PAY_WINDOW_SEC, PaymentScreen } from '@/screens/Payment'
import { WalletScreen, type TransferState } from '@/screens/Wallet'
import { Logo } from '@/components/Logo'
import { StoreLogo } from '@/components/StoreLogo'
import { Button, MoneyText } from '@/components/ui'
import { navigateWithPreload } from '@/components/effects/ReactBits'
import { LanguageToggle, useLang } from '@/state/LanguageContext'
import { cn, formatMoney } from '@/lib/format'
import { AppViewport, DEVICE_H, PhoneFrame } from './PhoneFrame'
import { useMediaQuery, useViewport } from './useMedia'
import { useWorkspace } from './WorkspaceLayout'

const TICK_MS = 850
const noop = () => {}
const demoDraft = defaultDraft()
const DEMO_ORDER: Order = {
  id: 'SVK3SJM4',
  storeId: 'go',
  total: 486500,
  itemCount: 10,
  transferCode: 'SVK3SJM4',
  createdAt: 0,
  status: 'pending',
  paidAt: 0,
}
const DEMO_WALLET_AFTER: Wallet = {
  ...defaultWallet,
  savingsBalance: defaultWallet.savingsBalance + 113500,
  streakWeeks: defaultWallet.streakWeeks + 1,
  transactions: [
    { id: 'demo-new', label: 'Dư ngân sách tuần 30/11', date: 'Hôm nay', amount: 113500, kind: 'tiet_kiem' },
    ...defaultWallet.transactions,
  ],
}
const avatar = (
  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-[14px] font-medium text-white">
    MI
  </span>
)

interface DemoStep {
  code: string
  shortLabel: string
  title: string
  role: string
  watchTarget: string
  description: string
  ticks: number
  scrollTopAt?: number[]
  status: (t: number) => string
  render: (t: number) => ReactNode
}

const pick = <T,>(t: number, table: Array<[number, T]>, fallback: T): T => {
  let v = fallback
  for (const [at, val] of table) if (t >= at) v = val
  return v
}
const at = (t: number, map: Record<number, string>) => map[t]

const recipe = recipeById('ga-chien-sa')

const STEPS: DemoStep[] = [
  {
    code: '01',
    shortLabel: 'GIA ĐÌNH',
    title: 'Khai báo gia đình & mục tiêu',
    role: 'NGƯỜI DÙNG',
    watchTarget: 'XEM: ĐIỆN THOẠI',
    description:
      'Người dùng chọn 2 người lớn và mục tiêu Giữ cân & ăn cân bằng. Savory tự tính suất ăn và mở bảng thông số dinh dưỡng tuỳ chỉnh.',
    ticks: 7,
    status: (t) => (t < 2 ? 'Chọn số người ăn: 2 người lớn' : t < 4 ? 'Chọn mục tiêu: Giữ cân & ăn cân bằng' : 'Sang bước tiếp theo'),
    render: (t) => (
      <OnboardingShell
        step={0}
        title="Nhà bạn có bao nhiêu người ăn?"
        subtitle="Người lớn tính 1 suất, trẻ em 0,5 suất mỗi bữa."
        ctaLabel="Tiếp tục"
        focus={t >= 5 ? 'cta' : undefined}
      >
        <FamilyStep
          draft={{
            ...demoDraft,
            adults: t >= 2 ? '2' : '1',
            goal: t >= 4 ? 'can_bang' : null,
            nutrition: t >= 4 ? nutritionDefaults('can_bang') : null,
          }}
          update={noop}
          onSkip={noop}
          focus={at(t, { 1: 'adults-plus', 3: 'goal-can_bang' })}
        />
      </OnboardingShell>
    ),
  },
  {
    code: '02',
    shortLabel: 'KHẨU VỊ',
    title: 'Chặn cứng dị ứng & khẩu vị',
    role: 'CODE THUẦN',
    watchTarget: 'XEM: BỘ LỌC CỨNG',
    description:
      'Đánh dấu dị ứng Tôm, Đậu phộng và né Đồ cay. Nguyên liệu dị ứng bị khoá cứng 100% ở tầng truy vấn trước khi AI nhìn thấy thực đơn.',
    ticks: 9,
    status: (t) =>
      t < 3 ? 'Đánh dấu dị ứng: Tôm' : t < 5 ? 'Đánh dấu dị ứng: Đậu phộng' : t < 7 ? 'Không thích: Đồ cay' : 'Sang bước tiếp theo',
    render: (t) => (
      <OnboardingShell
        step={2}
        title="Khẩu vị & dị ứng thực phẩm"
        subtitle="Dị ứng bị chặn tuyệt đối. Món không thích sẽ được hạn chế."
        ctaLabel="Tiếp tục"
        focus={t >= 7 ? 'cta' : undefined}
      >
        <TasteStep
          draft={{
            ...demoDraft,
            cuisines: { viet: ['Miền Nam'] },
            allergies: [...(t >= 2 ? ['Tôm'] : []), ...(t >= 4 ? ['Đậu phộng'] : [])],
            dislikes: t >= 6 ? ['Đồ cay'] : [],
          }}
          update={noop}
          focus={at(t, { 1: 'a-Tôm', 3: 'a-Đậu phộng', 5: 'd-Đồ cay' })}
        />
      </OnboardingShell>
    ),
  },
  {
    code: '03',
    shortLabel: 'NGÂN SÁCH',
    title: 'Thiết bị bếp & trần 600.000đ',
    role: 'NGƯỜI DÙNG',
    watchTarget: 'XEM: NGÂN SÁCH',
    description:
      'Chọn các dụng cụ bếp sẵn có (Bếp nấu, Nồi cơm, Nồi chiên không dầu) và khoá ngân sách đi chợ tuần ở mức 600.000đ.',
    ticks: 7,
    status: (t) => (t < 3 ? 'Thêm thiết bị: Nồi chiên không dầu' : t < 5 ? 'Đặt ngân sách tuần: 600.000đ' : 'Bắt đầu lên kế hoạch'),
    render: (t) => (
      <OnboardingShell
        step={4}
        title="Thiết bị bếp & ngân sách tuần"
        subtitle="Savory chỉ gợi ý món nấu được bằng dụng cụ bạn có, trong số tiền bạn đặt."
        ctaLabel="Hoàn tất & Lên kế hoạch tuần"
        focus={t >= 5 ? 'cta' : undefined}
      >
        <KitchenBudgetStep
          draft={{
            ...demoDraft,
            equipment: t >= 2 ? ['bep', 'noi_com', 'noi_chien', 'chao'] : ['bep', 'noi_com', 'chao'],
            budget: t >= 4 ? '600000' : '400000',
          }}
          update={noop}
          focus={at(t, { 1: 'e-noi_chien', 3: 'b-600000' })}
        />
      </OnboardingShell>
    ),
  },
  {
    code: '04',
    shortLabel: 'SAVORY AI',
    title: 'RAG lọc món & khoá trần VNĐ',
    role: 'AI RAG + RULES',
    watchTarget: 'XEM: AI ENGINE',
    description:
      'RAG pgvector truy xuất món Việt hợp bếp, lọc 0% dị ứng; LLM ghép 14 bữa đa dạng và code thuần tính giá siêu thị đảm bảo không vượt trần.',
    ticks: 7,
    status: (t) =>
      pick(
        t,
        [
          [0, 'Lọc cứng dị ứng tôm & đậu phộng'],
          [2, 'Truy vấn RAG kho 364 món'],
          [4, 'Ghép 14 bữa & tính giá Co.op · GO!'],
          [5, 'Khoá trần ≤ 600.000đ — dư 113.500đ'],
        ],
        'Khởi động Savory AI',
      ),
    render: (t) => (
      <AiLoadingScreen
        done={Math.min(5, t)}
        mealCount={14}
        steps={aiStepsFor(defaultProfile)}
      />
    ),
  },
  {
    code: '05',
    shortLabel: 'THỰC ĐƠN',
    title: 'Ra thực đơn 7 ngày, dư 113.500đ',
    role: 'SAVORY AI',
    watchTarget: 'XEM: KẾT QUẢ TUẦN',
    description:
      'Tổng chi phí chỉ 486.500đ trên ngân sách 600.000đ (81%). Mỗi bữa hiển thị rõ chi phí, kcal và lý do AI lựa chọn.',
    ticks: 7,
    status: (t) => (t < 3 ? 'Tổng tuần 486.500đ · Dư 113.500đ' : t < 5 ? 'Chọn Thứ 3 xem bữa tối' : 'Mở chi tiết món Gà chiên sả'),
    render: (t) => (
      <PlanScreen
        plan={weeklyPlan}
        profile={defaultProfile}
        selectedDay={t >= 3 ? 1 : 0}
        onSelectDay={noop}
        onOpenRecipe={noop}
        ratings={defaultTaste.ratings}
        traits={[]}
        onRate={noop}
        onSwap={() => true}
        onCreateCart={noop}
        headerRight={avatar}
        focus={at(t, { 2: 'day-1', 5: 'meal-ga-chien-sa' })}
      />
    ),
  },
  {
    code: '06',
    shortLabel: 'CÔNG THỨC',
    title: 'Đổi khẩu phần & chấm 5 sao',
    role: 'HỌC KHẨU VỊ',
    watchTarget: 'XEM: CÔNG THỨC',
    description:
      'Tăng từ 2 lên 4 khẩu phần để nguyên liệu tự nhân tỉ lệ tức thì; chấm sao để cập nhật vector khẩu vị cho thực đơn tuần sau.',
    ticks: 8,
    status: (t) => (t < 3 ? 'Xem công thức Gà chiên sả & nguồn gốc' : t < 5 ? 'Tăng 2 → 4 khẩu phần (nguyên liệu ×2)' : 'Chấm 5 sao dạy AI khẩu vị'),
    render: (t) => (
      <RecipeScreen
        recipe={recipe}
        servings={t >= 4 ? 4 : 2}
        onServings={noop}
        rating={t >= 6 ? 5 : 0}
        onRate={noop}
        saved={t >= 2}
        onToggleSave={noop}
        onSubmitFeedback={() => []}
        onBack={noop}
        focus={at(t, { 3: 'servings-plus', 5: 'star-5' })}
      />
    ),
  },
  {
    code: '07',
    shortLabel: 'GIỎ & QR',
    title: 'So giá Co.op · GO! & thanh toán VietQR',
    role: 'FINTECH',
    watchTarget: 'XEM: THANH TOÁN',
    description:
      'Gom nguyên liệu cả tuần vào giỏ hàng, chọn GO! (rẻ hơn Co.op 120.200đ, chỉ 486.500đ), quét mã VietQR và nhận xác nhận tự động (bản thử dùng sandbox SePay mô phỏng MoMo).',
    ticks: 10,
    scrollTopAt: [4],
    status: (t) =>
      t < 3
        ? 'So giá 2 siêu thị — GO! rẻ nhất 486.500đ'
        : t < 5
          ? 'Tạo đơn & sinh mã VietQR'
          : t < 7
            ? 'Đang chờ xác nhận (sandbox SePay)...'
            : 'Thanh toán thành công! Đã cập nhật Ví',
    render: (t) =>
      t < 4 ? (
        <CartScreen
          cart={defaultCart}
          excluded={[]}
          onToggleItem={noop}
          onSelectStore={noop}
          budget={600000}
          mealCount={14}
          onCheckout={noop}
          onBack={noop}
          focus={at(t, { 1: 'store-go', 3: 'checkout' })}
        />
      ) : (
        <PaymentScreen
          order={{ ...DEMO_ORDER, status: t >= 7 ? 'paid' : 'pending' }}
          store={stores.find((s) => s.id === 'go') ?? stores[0]}
          onBack={noop}
          onSimulatePaid={noop}
          onRenew={noop}
          onWallet={noop}
          onPlan={noop}
          remainingSec={PAY_WINDOW_SEC - t * 3}
          deliveryStage={t >= 9 ? 3 : t >= 8 ? 2 : 0}
          focus={at(t, { 6: 'sim-pay' })}
        />
      ),
  },
  {
    code: '08',
    shortLabel: 'TIẾT KIỆM',
    title: 'Chuyển tiền dư vào Sổ tiết kiệm',
    role: 'SỔ TIẾT KIỆM',
    watchTarget: 'XEM: TÍCH LUỸ',
    description:
      'Khoản dư +113.500đ từ ngân sách tuần được chuyển vào sổ tiết kiệm MoMo của bạn (tổng tăng từ 420.000đ lên 533.500đ).',
    ticks: 8,
    status: (t) =>
      t < 3 ? 'Dư 113.500đ sẵn sàng chuyển tiết kiệm' : t < 5 ? 'Xác nhận chuyển vào Sổ tiết kiệm' : 'Sổ tiết kiệm tăng lên 533.500đ!',
    render: (t) => {
      const state: TransferState = t < 3 ? 'idle' : t < 4 ? 'confirm' : t < 5 ? 'moving' : 'done'
      return (
        <WalletScreen
          wallet={state === 'done' ? DEMO_WALLET_AFTER : defaultWallet}
          weekBudget={600000}
          spent={486500}
          transfer={state}
          onRequestTransfer={noop}
          onConfirmTransfer={noop}
          onCancelTransfer={noop}
          focus={at(t, { 2: 'transfer', 3: 'confirm-transfer' })}
        />
      )
    },
  },
]

const STORE_PRICES: Array<{ id: StoreId; name: string; price: number; best?: boolean }> = [
  { id: 'go', name: 'GO!', price: 486500, best: true },
  { id: 'coop', name: 'Co.op Online', price: 606700 },
]

const DEMO_STEP_EN: Array<{
  title: string
  role: string
  description: string
  status: string
}> = [
  {
    title: 'Household size & nutrition goals',
    role: 'USER',
    description: 'Set up 2 adults, Balanced & Maintain goal, and 2 home-cooked meals per day (14 meals/week).',
    status: 'Setting up 2 adults · Balanced goal',
  },
  {
    title: 'Hard-lock allergens: Shrimp & Peanuts',
    role: 'SAFETY FILTER',
    description: 'Savory filters out 100% of allergen dishes at the database level before the AI ever recommends a meal.',
    status: 'Hard-locking Shrimp & Peanuts (0% leak)',
  },
  {
    title: 'Kitchen appliances & 600,000đ cap',
    role: 'USER',
    description: 'Select available appliances (Stove, Rice Cooker, Air Fryer) and cap weekly grocery spend at 600,000đ.',
    status: 'Air Fryer selected · Cap 600,000đ/week',
  },
  {
    title: 'RAG filtering & VND budget lock',
    role: 'AI RAG + RULES',
    description: 'pgvector RAG retrieves compatible dishes with 0% allergens; LLM plans 14 meals and pure code guarantees cost ≤ cap.',
    status: 'Querying 364 dishes & locking ≤ 600,000đ',
  },
  {
    title: '7-day meal plan with 113,500đ surplus',
    role: 'SAVORY AI',
    description: 'Total cost is just 486,500đ out of 600,000đ (81%). Every meal displays cost, kcal, and AI reasoning.',
    status: '14 meals ready · 113,500đ weekly surplus',
  },
  {
    title: 'Recipe scaling & star ratings',
    role: 'TASTE LEARNING',
    description: 'Scale servings dynamically, check off ingredients, and rate meals so Savory learns your family’s taste.',
    status: 'Scaling servings & rating 5★',
  },
  {
    title: 'Co.op · GO! prices & VietQR payment',
    role: 'FINTECH',
    description: 'Gather the week’s ingredients, pick GO! (120,200đ cheaper than Co.op, just 486,500đ), scan the VietQR and get confirmed automatically (the pilot uses a SePay sandbox simulating MoMo).',
    status: 'GO! is cheaper · payment confirmed',
  },
  {
    title: 'Move the surplus to savings',
    role: 'SAVINGS',
    description: 'The weekly +113,500đ surplus moves into your MoMo savings (total grows from 420,000đ to 533,500đ).',
    status: 'Savings grow to 533,500đ!',
  },
]

/** Calm, minimalist Apple-style Live Context Rail — 3 clean cards synced with the iPhone */
function LiveContextRail({ step, tick }: { step: number; tick: number }) {
  const { t } = useLang()
  const budgetSet = step >= 2
  const planReady = step >= 4
  const paid = step >= 7 || (step === 6 && tick >= 7)
  const savedDone = step === 7 && tick >= 5
  const savingsBalance = savedDone ? 533500 : 420000
  const fillPct = planReady ? 81 : budgetSet ? 18 : 0

  return (
    <div className="hidden w-[290px] shrink-0 flex-col gap-3.5 xl:flex">
      {/* Card 1: Budget & Savings Ring/Bar */}
      <div className="rounded-[24px] bg-cream p-5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
            {t('Ngân sách tuần', 'Weekly Budget')}
          </span>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors duration-300',
              planReady ? 'bg-herb-wash text-herb' : 'bg-white text-muted',
            )}
          >
            {planReady ? t('Dư +113.500đ', 'Saved +113.5k') : budgetSet ? t('Trần 600k', '600k cap') : t('Đang thiết lập', 'Setting up')}
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="tabular text-[26px] leading-none font-semibold tracking-[-0.03em] text-ink">
            {planReady ? '486.500đ' : budgetSet ? '600.000đ' : '—'}
          </span>
          {planReady && <span className="text-[12.5px] text-muted">/ 600.000đ</span>}
        </div>

        <div className="mt-3.5 h-2 overflow-hidden rounded-full bg-ink/[0.07]">
          <div
            className="h-full rounded-full bg-herb transition-[width] duration-700 ease-out"
            style={{ width: `${fillPct}%` }}
          />
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-ink/[0.06] pt-3 text-[12px]">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <PiggyBank size={14} className="text-herb" /> {t('Sổ tiết kiệm', 'Savings ledger')}
          </span>
          <span className={cn('tabular font-semibold transition-colors', savedDone ? 'text-herb' : 'text-ink')}>
            {formatMoney(savingsBalance)}
          </span>
        </div>
      </div>

      {/* Card 2: Hard Allergy Filter */}
      <div className="rounded-[24px] bg-cream p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
            <ShieldCheck size={15} className="text-herb" />
            {t('Lọc cứng dị ứng', 'Hard allergen filter')}
          </span>
          <span className="text-[11px] font-semibold text-herb">{t('0% lọt', '0% leak')}</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink shadow-xs">
            {t('Tôm', 'Shrimp')}
          </span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink shadow-xs">
            {t('Đậu phộng', 'Peanuts')}
          </span>
          <span className="rounded-full bg-herb-wash px-2.5 py-1 text-[11.5px] font-medium text-herb">
            {t('Đã khoá an toàn', 'Locked safe')}
          </span>
        </div>
      </div>

      {/* Card 3: Focused Contextual Card for Current Phase */}
      <div key={step >= 6 ? 'pay' : step >= 4 ? 'ai' : 'setup'} className="animate-fade-up rounded-[24px] bg-cream p-5" style={{ animationDuration: '320ms' }}>
        {step >= 6 ? (
          <>
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                <Store size={14} className="text-terra" />
                {t('So giá Co.op · GO!', 'Co.op vs GO! prices')}
              </span>
              {paid && <span className="text-[11px] font-semibold text-herb">VietQR ✓</span>}
            </div>
            <div className="space-y-2">
              {STORE_PRICES.map((st) => (
                <div
                  key={st.id}
                  className={cn(
                    'flex items-center justify-between rounded-2xl px-3 py-2 text-[12px] transition-all',
                    st.best ? 'bg-white shadow-card ring-1 ring-herb/30' : 'bg-white/60',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <StoreLogo id={st.id} size={20} />
                    <span className="font-medium text-ink">{st.name}</span>
                  </div>
                  <span className={cn('tabular font-semibold', st.best ? 'text-herb' : 'text-muted')}>
                    {formatMoney(st.price)}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : step >= 4 ? (
          <>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                <Sparkles size={14} className="text-terra" />
                Savory AI · RAG + Rules
              </span>
              <span className="live-dot h-2 w-2 rounded-full bg-herb" />
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
              {t(
                'Truy xuất kho 364 món, lọc món hợp bếp, ghép thành 14 bữa trong tuần với tổng chi phí 486.500đ (81% trần ngân sách).',
                'Searched 364 recipes for kitchen-matched dishes and planned 14 weekly meals totaling 486,500đ (81% of budget cap).',
              )}
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[11.5px] text-ink shadow-xs">
              <ShoppingBasket size={14} className="shrink-0 text-terra" />
              <span>{t('Tự động gom 10 nguyên liệu cần mua', 'Auto-grouped 10 weekly grocery items')}</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                <Sparkles size={14} className="text-terra" />
                {t('Hồ sơ đang thiết lập', 'Household Profile')}
              </span>
              <span className="text-[11px] font-medium text-muted">
                {t('Bước', 'Step')} {step + 1}/3
              </span>
            </div>
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between rounded-xl bg-white px-3 py-2">
                <dt className="text-muted">{t('Gia đình', 'Family')}</dt>
                <dd className="font-semibold text-ink">{t('2 người lớn · 2 bữa/ngày', '2 adults · 2 meals/day')}</dd>
              </div>
              <div className="flex justify-between rounded-xl bg-white px-3 py-2">
                <dt className="text-muted">{t('Thiết bị bếp', 'Appliances')}</dt>
                <dd className="font-semibold text-ink">
                  {step >= 2 ? t('Nồi chiên không dầu', 'Air fryer') : t('Bếp & nồi cơm', 'Stove & rice cooker')}
                </dd>
              </div>
              <div className="flex justify-between rounded-xl bg-white px-3 py-2">
                <dt className="text-muted">{t('Trần chi tiêu', 'Budget cap')}</dt>
                <dd className="tabular font-semibold text-terra">
                  {step >= 2 ? t('600.000đ / tuần', '600,000đ / week') : t('Đang chọn...', 'Selecting...')}
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </div>
  )
}

export function DemoPlayer() {
  const { lang, t } = useLang()
  const router = useRouter()
  const wide = useMediaQuery('(min-width: 1024px)')
  const { h } = useViewport()
  const { setMode, replayNonce } = useWorkspace()

  const [step, setStep] = useState(0)
  const [tick, setTick] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [finished, setFinished] = useState(false)
  const scrollRef = useRef<HTMLElement>(null)
  const current = STEPS[step]

  useEffect(() => {
    if (replayNonce > 0) {
      setStep(0)
      setTick(0)
      setFinished(false)
      setPlaying(true)
    }
  }, [replayNonce])

  useEffect(() => {
    if (!playing || finished) return
    const t = setTimeout(() => {
      if (tick + 1 < current.ticks) setTick(tick + 1)
      else if (step + 1 < STEPS.length) {
        setStep(step + 1)
        setTick(0)
      } else setFinished(true)
    }, TICK_MS)
    return () => clearTimeout(t)
  }, [playing, finished, tick, step, current.ticks])

  // Keyboard shortcuts (Space, ArrowLeft, ArrowRight) just like Velo!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (finished) {
          setStep(0)
          setTick(0)
          setFinished(false)
          setPlaying(true)
        } else setPlaying((p) => !p)
      } else if (e.code === 'ArrowRight') {
        setStep((s) => Math.min(STEPS.length - 1, s + 1))
        setTick(0)
        setFinished(false)
      } else if (e.code === 'ArrowLeft') {
        setStep((s) => Math.max(0, s - 1))
        setTick(0)
        setFinished(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished])

  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [step])
  useLayoutEffect(() => {
    if (current.scrollTopAt?.includes(tick)) scrollRef.current?.scrollTo({ top: 0 })
  }, [current, tick])

  useEffect(() => {
    const main = scrollRef.current
    if (!main) return
    const el = main.querySelector<HTMLElement>('.demo-focus')
    if (!el || el.closest('.fixed')) return
    const m = main.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const scale = m.height / main.clientHeight || 1
    const delta = (r.top - m.top - (m.height - r.height) / 2) / scale
    if (Math.abs(delta) > 24) main.scrollBy({ top: delta, behavior: 'smooth' })
  }, [step, tick])

  const goTo = (i: number) => {
    setStep(Math.max(0, Math.min(STEPS.length - 1, i)))
    setTick(0)
    setFinished(false)
  }
  const restart = () => {
    goTo(0)
    setPlaying(true)
  }
  const next = () => {
    if (step === STEPS.length - 1) {
      setTick(current.ticks - 1)
      setFinished(true)
    } else goTo(step + 1)
  }
  const tryIt = () => {
    navigateWithPreload('/workspace')
  }

  // Smooth 60fps continuous fill for the active step's progress bar (eliminates choppy 850ms jumps)
  const [smoothPct, setSmoothPct] = useState(0)
  useEffect(() => {
    if (finished) {
      setSmoothPct(1)
      return
    }
    const base = tick / current.ticks
    const nextBase = (tick + 1) / current.ticks
    setSmoothPct(base)
    if (!playing) return

    let raf = 0
    const start = performance.now()
    const loop = (now: number) => {
      const p = Math.min(1, (now - start) / TICK_MS)
      setSmoothPct(base + (nextBase - base) * p)
      if (p < 1) raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [step, tick, playing, finished, current.ticks])

  const progressOf = (i: number) => (i < step || finished ? 1 : i > step ? 0 : smoothPct)

  const completionOverlay = finished ? (
    <div className="animate-fade-in absolute inset-0 z-50 flex items-end bg-ink/45 p-4 backdrop-blur-[3px]">
      <div className="animate-sheet-up w-full rounded-[32px] bg-white p-6 text-center shadow-float">
        <span className="animate-pop mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-herb-wash text-herb">
          <Sparkles size={26} strokeWidth={1.6} />
        </span>
        <h2 className="mt-3.5 text-[22px] leading-[1.16] font-semibold tracking-[-0.03em]">
          {t('Hoàn tất 8 bước Savory', '8-Step Savory Tour Complete')}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          {t('Từ khai báo gia đình đến sổ tiết kiệm — tuần này nhà bạn dư ', 'From family setup to savings ledger — this week you saved ')}
          <MoneyText value={113500} sign className="font-semibold text-herb" />.
        </p>
        <div className="mt-4 space-y-2">
          <Button block size="md" variant="primary" onClick={tryIt}>
            {t('Bắt đầu xài app ngay', 'Launch Savory App')}
          </Button>
          <Button block size="md" variant="secondary" onClick={restart} icon={<RotateCcw size={15} strokeWidth={1.8} />}>
            {t('Xem lại Demo từ đầu', 'Replay Demo')}
          </Button>
        </div>
      </div>
    </div>
  ) : null

  /* ============== DESKTOP CLEAN EDITORIAL WALKTHROUGH ============== */
  if (wide) {
    const phoneScale = Math.min(0.8, Math.max(0.58, (h - 196) / DEVICE_H))

    return (
      <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-cream px-6 py-4 xl:px-10">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_50%_at_75%_20%,#fff1ed_0%,rgba(250,246,240,0)_65%)]" />

        {/* 1. Slim Top Floating Capsule Bar */}
        <header className="animate-fade-up relative z-20 mx-auto flex h-[56px] w-full max-w-[1320px] shrink-0 items-center justify-between gap-4 rounded-full bg-white/90 px-5 shadow-card backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Link href="/workspace" className="transition-opacity hover:opacity-80">
              <Logo />
            </Link>
            <span className="h-4 w-px bg-ink/10" />
            <span className="text-[13px] font-medium text-muted">{t('Demo tự chạy · 8 bước', 'Auto Demo · 8 steps')}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />
            <span className="hidden rounded-full bg-cream px-3 py-1 text-[10px] font-semibold tracking-[0.08em] text-muted uppercase sm:inline">
              {t('Dữ liệu minh hoạ', 'Illustrative data')}
            </span>
            <Button size="sm" variant="primary" onClick={tryIt} trailing={<ArrowRight size={14} />}>
              {t('Bắt đầu xài app', 'Launch App')}
            </Button>
          </div>
        </header>

        {/* 2. Calm 2-Zone Stage (Left Story + Right Showcase Card with Context Rail & Hero iPhone) */}
        <main className="relative z-10 mx-auto my-4 grid w-full max-w-[1320px] flex-1 grid-cols-[340px_minmax(0,1fr)] items-center gap-8 xl:grid-cols-[360px_minmax(0,1fr)]">
          {/* Left Narrative & Clean 8-Step Jump List */}
          <div className="animate-fade-up flex h-full max-h-[700px] flex-col justify-between py-1 [animation-delay:60ms]">
            <div key={current.code + lang} className="animate-fade-up" style={{ animationDuration: '320ms' }}>
              <div className="flex items-center gap-3">
                <span className="tabular text-[48px] leading-none font-semibold tracking-[-0.04em] text-terra">
                  {current.code}
                </span>
                <div>
                  <span className="inline-block rounded-full bg-terra-wash px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.05em] text-terra-dark uppercase">
                    {lang === 'en' ? DEMO_STEP_EN[step].role : current.role}
                  </span>
                  <p className="mt-1 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
                    {t('Bước', 'Step')} {current.code} / 08
                  </p>
                </div>
              </div>

              <h1 className="mt-3.5 text-[28px] leading-[1.16] font-semibold tracking-[-0.03em] text-ink">
                {lang === 'en' ? DEMO_STEP_EN[step].title : current.title}
              </h1>
              <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                {lang === 'en' ? DEMO_STEP_EN[step].description : current.description}
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium text-ink shadow-card">
                <span className={cn('h-2 w-2 rounded-full', finished ? 'bg-herb' : playing ? 'live-dot bg-terra' : 'bg-muted')} />
                {lang === 'en' ? DEMO_STEP_EN[step].status : current.status(tick)}
              </div>
            </div>

            {/* Single Clean 8-Step Jump List */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold tracking-[0.08em] text-muted uppercase">
                  {t('Hành trình 8 bước', '8-Step Journey')}
                </span>
                <span className="text-[10px] font-medium tracking-[0.06em] text-muted uppercase">
                  {t('Bấm để nhảy', 'Click to jump')}
                </span>
              </div>
              <div className="divide-y divide-ink/[0.05] overflow-hidden rounded-[22px] bg-white shadow-card">
                {STEPS.map((s, i) => {
                  const active = i === step
                  const done = i < step || finished
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => goTo(i)}
                      className={cn(
                        'relative flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] transition-colors',
                        active ? 'bg-terra-wash/75 font-semibold text-ink' : 'text-muted hover:bg-cream/60 hover:text-ink',
                      )}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-terra" />}
                      <span className={cn('tabular w-5 text-[11px] font-semibold', active ? 'text-terra' : done ? 'text-herb' : 'text-muted/60')}>
                        {done && !active ? <Check size={13} strokeWidth={2.5} /> : s.code}
                      </span>
                      <span className="truncate">{lang === 'en' ? DEMO_STEP_EN[i].title : s.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right Elevated White Showcase Card — Spacious Context Rail + Prominent Hero iPhone */}
          <div className="animate-fade-up flex items-center justify-center gap-8 rounded-[36px] bg-white px-8 py-6 shadow-card [animation-delay:120ms] xl:justify-between xl:px-10">
            <LiveContextRail step={step} tick={tick} />

            <div className="flex flex-1 justify-center">
              <PhoneFrame desktop scale={phoneScale}>
                <AppViewport overlay={completionOverlay} scrollRef={scrollRef}>
                  <div key={step} className="animate-fade-up flex flex-1 flex-col" style={{ animationDuration: '300ms' }}>
                    {current.render(tick)}
                  </div>
                </AppViewport>
              </PhoneFrame>
            </div>
          </div>
        </main>

        {/* 3. Ultra-Clean Floating Playback Dock (Continuous 60fps 8-segment timeline, no duplicate buttons) */}
        <footer className="animate-fade-up relative z-20 mx-auto flex w-full max-w-[1320px] shrink-0 items-center justify-between gap-5 rounded-full bg-white/95 px-3.5 py-2 shadow-card backdrop-blur-md [animation-delay:180ms]">
          <div className="flex items-center gap-1.5">
            <Link
              href="/workspace"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cream px-3.5 text-[12px] font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              <ArrowLeft size={13} /> {t('Về app', 'Back to app')}
            </Link>
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={step === 0}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-cream-deep disabled:opacity-35"
              aria-label={t('Bước trước', 'Previous step')}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => (finished ? restart() : setPlaying(!playing))}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-terra px-4 text-[12px] font-semibold text-white transition-colors hover:bg-terra-dark"
            >
              {finished ? (
                <>
                  <RotateCcw size={13} /> {t('Xem lại Demo', 'Replay Demo')}
                </>
              ) : playing ? (
                <>
                  <Pause size={13} /> {t('Tạm dừng', 'Pause')}
                </>
              ) : (
                <>
                  <Play size={13} className="fill-current" /> {t('Tiếp tục', 'Resume')}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={next}
              disabled={finished}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-cream-deep disabled:opacity-35"
              aria-label={t('Bước tiếp', 'Next step')}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Continuous 60fps 8-Segment Progress Track */}
          <div className="flex flex-1 items-center gap-2 px-2">
            {STEPS.map((s, i) => (
              <button
                key={s.code}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${t('Chuyển đến bước', 'Jump to step')} ${s.code}`}
                className="group relative flex h-6 flex-1 items-center"
              >
                <span className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.08] transition-colors group-hover:bg-ink/[0.15]">
                  <span
                    className={cn(
                      'block h-full w-full origin-left rounded-full will-change-transform',
                      i < step || finished ? 'bg-herb' : 'bg-terra',
                    )}
                    style={{ transform: `scaleX(${progressOf(i).toFixed(4)})` }}
                  />
                </span>
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2.5 pr-1">
            <button
              type="button"
              onClick={restart}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-cream px-3 text-[11px] font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              <RotateCcw size={12} /> {t('Xem lại', 'Replay')}
            </button>
            <span className="tabular hidden text-[11px] font-medium text-muted xl:inline">
              {current.code} / 08 · SPACE ← →
            </span>
          </div>
        </footer>
      </div>
    )
  }

  /* ============== MOBILE / COMPACT FALLBACK ============== */
  const banner = (
    <div className="relative z-20 shrink-0 border-b border-ink/[0.06] bg-cream/95 px-4 pt-1 pb-3 backdrop-blur">
      <div className="flex items-center gap-2">
        <span className={cn('h-2 w-2 rounded-full', finished ? 'bg-herb' : playing ? 'live-dot bg-terra' : 'bg-muted')} />
        <span className="text-[12px] font-medium tracking-wide text-muted uppercase">
          {finished ? 'Đã xem hết' : playing ? 'Demo đang chạy' : 'Đã tạm dừng'}
        </span>
        <span className="tabular text-[12px] text-muted">· Bước {current.code}/08</span>
        <button
          type="button"
          onClick={restart}
          className="ml-auto inline-flex h-7 items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-medium text-ink shadow-card"
        >
          <RotateCcw size={12} strokeWidth={2} /> Xem lại
        </button>
      </div>
      <p key={`${step}-${current.status(tick)}`} className="animate-fade-in mt-1.5 truncate text-[15px] font-semibold tracking-[-0.01em]">
        {current.title} <span className="font-normal text-muted">— {current.status(tick)}</span>
      </p>
      <div className="mt-2.5 flex gap-1" role="tablist" aria-label="Các bước demo">
        {STEPS.map((s, i) => (
          <button key={s.code} type="button" onClick={() => goTo(i)} aria-label={`Bước ${i + 1}: ${s.title}`} className="group flex-1 py-1">
            <span className="block h-1 overflow-hidden rounded-full bg-ink/10 group-hover:bg-ink/20">
              <span className="block h-full rounded-full bg-terra transition-[width] duration-700 ease-linear" style={{ width: `${progressOf(i) * 100}%` }} />
            </span>
          </button>
        ))}
      </div>
    </div>
  )

  const iconBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream text-ink transition-colors hover:bg-cream-deep disabled:opacity-30'
  const controls = (
    <div className="relative z-20 flex shrink-0 items-center gap-2 border-t border-ink/[0.06] bg-white/90 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),24px)] backdrop-blur-xl">
      <button type="button" className={iconBtn} onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Bước trước">
        <ChevronLeft size={19} strokeWidth={1.8} />
      </button>
      {finished ? (
        <Button variant="dark" className="flex-1" onClick={restart} icon={<RotateCcw size={15} strokeWidth={1.9} />}>
          Xem lại Demo
        </Button>
      ) : (
        <Button
          variant="dark"
          className="flex-1"
          onClick={() => setPlaying(!playing)}
          icon={playing ? <Pause size={15} strokeWidth={1.9} /> : <Play size={15} strokeWidth={1.9} />}
        >
          {playing ? 'Tạm dừng' : 'Tiếp tục'}
        </Button>
      )}
      <button type="button" className={iconBtn} onClick={next} disabled={finished} aria-label="Bước tiếp">
        <ChevronRight size={19} strokeWidth={1.8} />
      </button>
      <Button variant="primary" onClick={tryIt} trailing={<ArrowRight size={15} strokeWidth={1.9} />}>
        Tự thử
      </Button>
    </div>
  )

  return (
    <AppViewport top={banner} bottom={controls} overlay={completionOverlay} scrollRef={scrollRef}>
      <div key={step} className="animate-fade-in flex flex-1 flex-col">
        {current.render(tick)}
      </div>
    </AppViewport>
  )
}
