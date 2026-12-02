import { useState } from 'react'
import { InfoDot } from '@/components/guide/Guide'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Coins,
  Flame,
  GraduationCap,
  Home,
  Loader2,
  Lock,
  LogOut,
  PencilLine,
  PiggyBank,
  Plane,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react'
import type { Wallet } from '@/lib/types'
import { Button, Card, IconBadge, MoneyText, NumberInput, ProgressRing } from '@/components/ui'
import { useLang } from '@/state/LanguageContext'
import { trTxLabel } from '@/lib/i18n/en'
import { cn } from '@/lib/format'
import { AppHeader, SectionTitle, focusCls } from './parts'

export type TransferState = 'idle' | 'confirm' | 'moving' | 'done'

interface Props {
  wallet: Wallet
  weekBudget: number
  spent: number
  /** Phần còn lại theo sổ cái thật (đã trừ tiền chuyển tiết kiệm). Bỏ trống thì = ngân sách − đã chi. */
  remaining?: number
  /** Lỗi khi ghi sổ tiết kiệm (vd. vượt số còn lại). */
  error?: string
  transfer: TransferState
  onRequestTransfer: () => void
  onConfirmTransfer: () => void
  onCancelTransfer: () => void
  account?: { email: string }
  onLogout?: () => void
  onDeleteData?: () => void
  onEditProfile?: () => void
  onUpdateGoal?: (goalName: string, goalAmount: number) => void
  onStartNewWeek?: (mode: 'edit' | 'quick') => void
  focus?: string
}

const GOAL_PRESETS = [
  { icon: Plane, vi: 'Quỹ du lịch', en: 'Travel Fund', amount: 3000000 },
  { icon: ShieldCheck, vi: 'Quỹ dự phòng', en: 'Emergency Fund', amount: 5000000 },
  { icon: Home, vi: 'Đồ gia dụng bếp', en: 'Kitchen Upgrade', amount: 2000000 },
  { icon: GraduationCap, vi: 'Quỹ học tập', en: 'Learning Fund', amount: 2500000 },
]

export function WalletScreen({
  wallet,
  weekBudget,
  spent,
  remaining: remainingProp,
  error,
  transfer,
  onRequestTransfer,
  onConfirmTransfer,
  onCancelTransfer,
  account,
  onLogout,
  onDeleteData,
  onEditProfile,
  onUpdateGoal,
  onStartNewWeek,
  focus,
}: Props) {
  const { lang, t } = useLang()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalNameInput, setGoalNameInput] = useState(wallet.goalName)
  const [goalAmountInput, setGoalAmountInput] = useState(wallet.goalAmount > 0 ? String(wallet.goalAmount) : '')

  const remaining = remainingProp ?? Math.max(0, weekBudget - spent)
  const hasGoal = Boolean(wallet.goalName.trim() && wallet.goalAmount > 0)
  const goalPct = hasGoal ? Math.min(1, wallet.savingsBalance / Math.max(1, wallet.goalAmount)) : 0
  const spentPct = Math.min(1, spent / Math.max(1, weekBudget))

  const openGoalEditor = () => {
    setGoalNameInput(wallet.goalName)
    setGoalAmountInput(wallet.goalAmount > 0 ? String(wallet.goalAmount) : '')
    setEditingGoal(true)
  }

  const saveGoal = () => {
    const cleanName = goalNameInput.trim()
    const parsedAmount = Number(goalAmountInput || '0')
    if (!cleanName || parsedAmount < 50000) return
    onUpdateGoal?.(cleanName, parsedAmount)
    setEditingGoal(false)
  }

  const displayGoalName =
    wallet.goalName === 'Quỹ du lịch Đà Lạt' ? t('Quỹ du lịch Đà Lạt', 'Da Lat Trip Fund') : wallet.goalName

  return (
    <div className="pb-8">
      <AppHeader
        eyebrow={t('Sổ tiết kiệm cá nhân', 'Personal savings')}
        title={t('Ví', 'Wallet')}
        right={
          onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium text-ink shadow-card ring-1 ring-ink/[0.04] transition-colors hover:bg-cream-deep"
            >
              <PencilLine size={14} strokeWidth={1.8} /> {t('Hồ sơ', 'Profile')}
            </button>
          )
        }
      />

      <div className="space-y-5 px-5">
        {/* 1. Apple Wallet / Bevel Savings Vault Card with Custom Goal */}
        <div data-guide="wallet-savings" className="relative overflow-hidden rounded-[28px] bg-brand p-5 text-white shadow-[0_18px_40px_-18px_rgba(201,61,31,0.6)]">
          <div className="pointer-events-none absolute -top-24 -right-12 h-56 w-56 rounded-full bg-herb/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-44 w-44 rounded-full bg-terra/22 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-white/65 uppercase">
                <PiggyBank size={13} strokeWidth={2} className="text-white" />
                {t('Sổ tiết kiệm MoMo', 'MoMo Savings')}
                <InfoDot topic="wallet-savings" className="ml-0.5 bg-white/20 text-white" />
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-white/90 ring-1 ring-white/10">
                <Flame size={12} strokeWidth={2} className="text-terra" /> {wallet.streakWeeks} {t('tuần liên tiếp', 'week streak')}
              </span>
            </div>

            <div className="mt-4">
              <MoneyText value={wallet.savingsBalance} animate duration={1200} className="block text-[38px] leading-none font-semibold tracking-[-0.035em]" />
              <p className="mt-1.5 text-[12px] text-white/55">{t('Tổng tích luỹ từ ngân sách dư hàng tuần', 'Total saved from weekly grocery surplus')}</p>
            </div>

            {/* Frosted goal tray: Edit mode / Active Goal / Blank Slate prompt */}
            <div className="mt-5 rounded-[18px] bg-white/[0.07] p-3.5 ring-1 ring-white/[0.08] backdrop-blur-sm">
              {editingGoal ? (
                <div className="animate-fade-in space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white">
                      <Target size={13} strokeWidth={2} className="text-white" />
                      {t('Đặt mục tiêu tiết kiệm', 'Set your savings goal')}
                    </span>
                    <button type="button" onClick={() => setEditingGoal(false)} className="text-[11.5px] text-white/60 hover:text-white">
                      {t('Đóng', 'Close')}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {GOAL_PRESETS.map((p) => {
                      const PIcon = p.icon
                      const label = lang === 'en' ? p.en : p.vi
                      return (
                        <button
                          key={p.vi}
                          type="button"
                          onClick={() => {
                            setGoalNameInput(label)
                            setGoalAmountInput(String(p.amount))
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 transition-colors hover:bg-white/20"
                        >
                          <PIcon size={11} strokeWidth={2} className="text-white" />
                          {label}
                        </button>
                      )
                    })}
                  </div>
                  <div className="space-y-2">
                    <input
                      value={goalNameInput}
                      onChange={(e) => setGoalNameInput(e.target.value)}
                      placeholder={t('Tên mục tiêu, vd: Du lịch Phú Quốc', 'Goal name, e.g. Summer Trip')}
                      className="h-9 w-full rounded-[12px] bg-white/10 px-3 text-[13px] text-white outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-white"
                    />
                    <div className="flex h-9 items-center gap-1.5 rounded-[12px] bg-white/10 px-3 ring-1 ring-white/15 focus-within:ring-white">
                      <NumberInput
                        value={goalAmountInput}
                        onChange={setGoalAmountInput}
                        group
                        placeholder="2.000.000"
                        aria-label={t('Số tiền mục tiêu', 'Target amount')}
                        className="min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-white outline-none placeholder:text-white/40"
                      />
                      <span className="text-[12px] text-white/55">đ</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!goalNameInput.trim() || Number(goalAmountInput || '0') < 50000}
                    onClick={saveGoal}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-white text-[13px] font-semibold text-brand-dark transition-opacity disabled:opacity-40"
                  >
                    <Check size={14} strokeWidth={2.6} /> {t('Lưu mục tiêu', 'Save goal')}
                  </button>
                </div>
              ) : hasGoal ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-white/90">
                      <Target size={13} strokeWidth={2} className="shrink-0 text-white" />
                      <span className="truncate">{displayGoalName}</span>
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular font-semibold text-white">{Math.round(goalPct * 100)}%</span>
                      {onUpdateGoal && (
                        <button
                          type="button"
                          onClick={openGoalEditor}
                          aria-label={t('Sửa mục tiêu tiết kiệm', 'Edit savings goal')}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/75 transition-colors hover:bg-white/20 hover:text-white"
                        >
                          <PencilLine size={11} strokeWidth={2} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-[1200ms]"
                      style={{ width: `${goalPct * 100}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-white/55">
                    <span>
                      {t('Mục tiêu', 'Target')} <MoneyText value={wallet.goalAmount} className="font-medium text-white/80" />
                    </span>
                    <span>
                      {t('Còn thiếu', 'To go')} <MoneyText value={Math.max(0, wallet.goalAmount - wallet.savingsBalance)} className="font-medium text-white/80" />
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white/10 text-white">
                      <Target size={17} strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-white">{t('Chưa đặt mục tiêu tiết kiệm', 'No savings goal yet')}</p>
                      <p className="text-[11px] text-white/55">{t('Tự đặt quỹ mục tiêu của riêng bạn', 'Create your own personal goal')}</p>
                    </div>
                  </div>
                  {onUpdateGoal && (
                    <button
                      type="button"
                      onClick={openGoalEditor}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-brand-dark transition-transform active:scale-95"
                    >
                      <Plus size={13} strokeWidth={2.6} /> {t('Đặt ngay', 'Set goal')}
                    </button>
                  )}
                </div>
              )}
            </div>

            <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/50">
              <ShieldCheck size={13} strokeWidth={1.9} className="mt-px shrink-0 text-white" />
              <span>
                {t(
                  'Savory không giữ tiền. Bạn duyệt thanh toán trong MoMo, phần dư được chuyển về sổ tiết kiệm MoMo của bạn.',
                  'Savory never holds your money. You approve payments in MoMo, and the surplus goes back to your MoMo savings.',
                )}
              </span>
            </p>
          </div>
        </div>

        {/* 2. Weekly Budget & Surplus Card (Bevel Ring + Iconic Breakdown) */}
        <Card className={cn('space-y-4', focusCls(focus, 'transfer'))}>
          <div className="flex items-center justify-between">
            <p className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
              <span className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-terra-wash text-terra">
                <WalletIcon size={14} strokeWidth={2} />
              </span>
              {t('Ngân sách tuần này', 'This Week’s Budget')}
            </p>
            <span className="rounded-full bg-herb-wash px-2.5 py-0.5 text-[11px] font-semibold text-herb">
              {Math.round(spentPct * 100)}% {t('đã chi', 'spent')}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <ProgressRing value={spentPct} size={82} stroke={8} color={remaining > 0 ? '#15803D' : '#B45309'}>
              <span className="tabular text-[17px] leading-none font-semibold tracking-[-0.02em]">{Math.round(spentPct * 100)}%</span>
              <span className="mt-0.5 text-[10px] text-muted">{t('đã dùng', 'used')}</span>
            </ProgressRing>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <Coins size={13} strokeWidth={1.9} className="text-ink/50" />
                  {t('Ngân sách', 'Budget')}
                </span>
                <MoneyText value={weekBudget} className="font-semibold text-ink" />
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <ShoppingBag size={13} strokeWidth={1.9} className="text-terra/80" />
                  {t('Đã chi đi chợ', 'Grocery spend')}
                </span>
                <MoneyText value={spent} className="font-semibold text-ink" />
              </div>
              <div className="flex items-center justify-between border-t border-ink/[0.06] pt-2 text-[13.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-herb">
                  <PiggyBank size={13.5} strokeWidth={2} />
                  {t('Còn dư', 'Surplus')}
                </span>
                <MoneyText value={remaining} sign={remaining > 0} className="text-[15px] font-semibold text-herb" />
              </div>
            </div>
          </div>

          {transfer === 'done' ? (
            <div className="animate-fade-up space-y-3">
              <div className="flex items-center justify-center gap-2 rounded-[16px] bg-herb-wash py-3 text-[14px] font-semibold text-herb">
                <Check size={16} strokeWidth={2.4} className="animate-pop" /> {t('Đã chuyển phần dư vào sổ tiết kiệm', 'Surplus moved to savings')}
              </div>
              {onStartNewWeek && (
                <div className="rounded-[20px] bg-cream p-4 ring-1 ring-ink/[0.04]">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terra-wash text-terra">
                      <Sparkles size={14} strokeWidth={1.9} />
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-ink">
                        {t('Hoàn tất tuần này! Sẵn sàng cho tuần mới?', 'Week complete! Ready for next week?')}
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted">
                        {t(
                          'Savory giữ nguyên sổ tiết kiệm & khẩu vị AI đã học, chỉ làm mới thực đơn và ngân sách cho tuần kế tiếp.',
                          'Savory keeps your savings & learned AI taste profile, resetting only next week’s plan and budget.',
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3.5 space-y-2">
                    <Button block size="md" variant="primary" onClick={() => onStartNewWeek('edit')}>
                      {t('Chỉnh ngân sách & lập tuần mới', 'Adjust budget & start new week')}
                    </Button>
                    <Button block size="sm" variant="secondary" onClick={() => onStartNewWeek('quick')}>
                      {t('Lên nhanh thực đơn tuần mới', 'Quick-generate next week')}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : transfer === 'confirm' || transfer === 'moving' ? (
            <div className="animate-fade-up rounded-[18px] bg-cream p-4 ring-1 ring-ink/[0.06]">
              <div className="flex items-start gap-3">
                <IconBadge icon={PiggyBank} tone="herb" size={40} />
                <div>
                  <p className="text-[14.5px] font-semibold">
                    {t('Chuyển', 'Move')} <MoneyText value={remaining} sign className="text-herb" /> {t('vào sổ tiết kiệm MoMo?', 'to your MoMo savings?')}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {t(
                      'Khi bạn xác nhận, số tiền này được chuyển vào sổ tiết kiệm trong MoMo của chính bạn. Savory không giữ tiền và không tự rút tiền từ tài khoản của bạn.',
                      'When you confirm, this amount moves into the savings in your own MoMo account. Savory never holds your money or withdraws it on its own.',
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={onCancelTransfer} disabled={transfer === 'moving'}>
                  {t('Huỷ', 'Cancel')}
                </Button>
                <Button
                  variant="dark"
                  onClick={onConfirmTransfer}
                  data-guide="confirm-transfer"
                  disabled={transfer === 'moving'}
                  icon={transfer === 'moving' ? <Loader2 size={16} className="animate-spin" /> : undefined}
                  className={focusCls(focus, 'confirm-btn')}
                >
                  {transfer === 'moving' ? t('Đang chuyển…', 'Moving…') : t('Xác nhận chuyển', 'Confirm transfer')}
                </Button>
              </div>
            </div>
          ) : remaining > 0 ? (
            <Button
              block
              size="lg"
              variant="dark"
              className={focusCls(focus, 'transfer-btn')}
              onClick={onRequestTransfer}
              data-guide="transfer"
              icon={<PiggyBank size={17} strokeWidth={1.8} />}
            >
              {t('Chuyển phần dư vào sổ tiết kiệm', 'Move Surplus to Savings')}
            </Button>
          ) : (
            <p className="rounded-[14px] bg-amber-wash px-4 py-3 text-center text-[13px] font-medium text-amber">
              {t('Tuần này chưa có phần dư để chuyển.', 'No surplus remaining this week.')}
            </p>
          )}
          {error ? <p className="rounded-[14px] bg-alert-wash px-4 py-3 text-[13px] text-alert">{error}</p> : null}
        </Card>

        {/* 3. Fintech Ledger History Feed */}
        <div>
          <SectionTitle
            aside={
              wallet.transactions.length > 0 && (
                <span className="tabular inline-flex items-center gap-1 rounded-full bg-ink/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-ink/70">
                  <Receipt size={11} strokeWidth={2} />
                  {wallet.transactions.length} {t('giao dịch', 'transactions')}
                </span>
              )
            }
          >
            {t('Lịch sử sổ cái', 'Ledger History')}
          </SectionTitle>
          <Card padding="none" className="divide-y divide-ink/[0.05] overflow-hidden">
            {wallet.transactions.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-7 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-cream text-muted">
                  <Receipt size={20} strokeWidth={1.6} />
                </span>
                <p className="mt-2.5 text-[13.5px] font-medium text-ink">{t('Chưa có giao dịch nào', 'No ledger entries yet')}</p>
                <p className="mt-1 text-[12px] text-muted">
                  {t('Khi bạn đi chợ hoặc chuyển tiền dư, lịch sử sẽ tự động hiện ở đây.', 'Your grocery orders and saved surplus will appear here.')}
                </p>
              </div>
            ) : (
              wallet.transactions.map((tx, i) => {
                const saving = tx.kind === 'tiet_kiem'
                const isToday = tx.date === 'Hôm nay'
                return (
                  <div key={tx.id} className={cn('flex items-center gap-3 px-4 py-3.5 transition-colors', i === 0 && isToday && 'animate-fade-up bg-herb-wash/45')}>
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]',
                        saving ? 'bg-lime text-ink' : 'bg-terra-wash text-terra',
                      )}
                    >
                      {saving ? <ArrowDownLeft size={18} strokeWidth={2} /> : <ArrowUpRight size={18} strokeWidth={2} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-medium text-ink">{trTxLabel(tx.label, lang)}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted">
                        <span>{isToday ? t('Hôm nay', 'Today') : tx.date}</span>
                        <span className="h-1 w-1 rounded-full bg-ink/20" />
                        <span className={saving ? 'font-medium text-herb' : 'text-terra/80'}>{saving ? t('Tiết kiệm', 'Savings') : t('Đi chợ', 'Groceries')}</span>
                      </span>
                    </span>
                    <MoneyText value={tx.amount} sign className={cn('text-[15px] font-semibold', saving ? 'text-herb' : 'text-ink')} />
                  </div>
                )
              })
            )}
          </Card>
        </div>

        {/* 4. Understated Account & Privacy Security Card */}
        <Card className="space-y-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-info-wash text-info">
              <Lock size={16} strokeWidth={1.9} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold tracking-[-0.01em]">{t('Tài khoản & quyền riêng tư', 'Account & Privacy')}</p>
              <p className="truncate text-[12px] text-muted">{account?.email ?? t('Chưa đăng nhập', 'Not signed in')}</p>
            </div>
          </div>
          <p className="text-[12.5px] leading-relaxed text-muted">
            {t(
              'Savory tuân thủ Luật Bảo vệ dữ liệu cá nhân: dữ liệu ăn uống được mã hoá, ẩn danh trước khi gửi tới AI, và bạn có quyền xem, sửa hoặc xoá bất cứ lúc nào.',
              'Savory complies with Vietnam’s Personal Data Protection Law: dietary data is encrypted, anonymized before AI processing, and you can view, edit, or delete it anytime.',
            )}
          </p>
          {confirmDelete ? (
            <div className="animate-fade-up rounded-[16px] bg-alert-wash p-3.5">
              <p className="text-[13.5px] font-semibold text-alert">{t('Xoá vĩnh viễn dữ liệu cá nhân?', 'Permanently delete personal data?')}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink/70">
                {t(
                  'Hồ sơ gia đình, thực đơn, đánh giá và sổ tiết kiệm trên thiết bị này sẽ bị xoá. Không thể hoàn tác.',
                  'Family profile, meal plans, ratings, and savings ledger on this device will be permanently removed. This cannot be undone.',
                )}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)}>
                  {t('Huỷ', 'Cancel')}
                </Button>
                <Button size="sm" className="!bg-alert hover:!bg-[#b91c1c]" onClick={onDeleteData}>
                  {t('Xoá vĩnh viễn', 'Delete forever')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <Button variant="secondary" size="sm" className="h-10" onClick={onLogout} icon={<LogOut size={14} strokeWidth={1.8} />}>
                {t('Đăng xuất', 'Sign out')}
              </Button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium text-alert ring-1 ring-alert/25 transition-colors hover:bg-alert-wash"
              >
                <Trash2 size={14} strokeWidth={1.8} /> {t('Xoá dữ liệu', 'Delete data')}
              </button>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
