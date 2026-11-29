import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, Flame, Loader2, Lock, LogOut, PencilLine, PiggyBank, ShieldCheck, Sparkles, Target, Trash2 } from 'lucide-react'
import type { Wallet } from '@/lib/types'
import { Button, Card, IconBadge, MoneyText, ProgressRing } from '@/components/ui'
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
  onStartNewWeek?: (mode: 'edit' | 'quick') => void
  focus?: string
}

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
  onStartNewWeek,
  focus,
}: Props) {
  const { lang, t } = useLang()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const remaining = remainingProp ?? Math.max(0, weekBudget - spent)
  const goalPct = Math.min(1, wallet.savingsBalance / Math.max(1, wallet.goalAmount))
  const spentPct = Math.min(1, spent / Math.max(1, weekBudget))

  return (
    <div className="pb-8">
      <AppHeader
        eyebrow={t('Sổ tiết kiệm cá nhân', 'Personal savings ledger')}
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
        {/* 1. Apple Wallet / Bevel Savings Vault Card */}
        <div className="relative overflow-hidden rounded-[28px] bg-slate-deep p-5 text-white shadow-[0_22px_48px_-22px_rgba(22,26,29,0.65)] ring-1 ring-white/10">
          <div className="pointer-events-none absolute -top-24 -right-12 h-56 w-56 rounded-full bg-herb/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-44 w-44 rounded-full bg-terra/22 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
                {t('Sổ tiết kiệm Savory', 'Savory Savings Vault')}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-white/90 ring-1 ring-white/10">
                <Flame size={12} strokeWidth={2} className="text-terra" /> {wallet.streakWeeks} {t('tuần liên tiếp', 'week streak')}
              </span>
            </div>

            <div className="mt-4">
              <MoneyText value={wallet.savingsBalance} animate duration={1200} className="block text-[38px] leading-none font-semibold tracking-[-0.035em]" />
              <p className="mt-1.5 text-[12px] text-white/55">{t('Tổng tích luỹ từ ngân sách dư hàng tuần', 'Total saved from weekly grocery surplus')}</p>
            </div>

            {/* Frosted goal tray */}
            <div className="mt-5 rounded-[18px] bg-white/[0.07] p-3.5 ring-1 ring-white/[0.08] backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-white/90">
                  <Target size={13} strokeWidth={2} className="shrink-0 text-[#4ade80]" />
                  <span className="truncate">{t(wallet.goalName, 'Da Lat Family Trip Fund')}</span>
                </span>
                <span className="tabular shrink-0 font-semibold text-[#4ade80]">{Math.round(goalPct * 100)}%</span>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-herb to-[#4ade80] transition-all duration-[1200ms]"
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
            </div>

            <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/50">
              <ShieldCheck size={13} strokeWidth={1.9} className="mt-px shrink-0 text-[#4ade80]" />
              <span>
                {t(
                  'Không lưu ký tiền — sổ chỉ ghi chép, tiền vẫn nằm trong tài khoản ngân hàng của bạn.',
                  'Non-custodial ledger — your money always stays in your own bank account.',
                )}
              </span>
            </p>
          </div>
        </div>

        {/* 2. Weekly Budget & Surplus Card (Bevel Ring + Breakdown) */}
        <Card className={cn('space-y-4', focusCls(focus, 'transfer'))}>
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-semibold tracking-[-0.01em]">{t('Ngân sách tuần này', 'This Week’s Budget')}</p>
            <span className="rounded-full bg-herb-wash px-2.5 py-0.5 text-[11px] font-semibold text-herb">
              {Math.round(spentPct * 100)}% {t('đã chi', 'spent')}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <ProgressRing value={spentPct} size={82} stroke={8} color={remaining > 0 ? '#15803D' : '#B45309'}>
              <span className="tabular text-[17px] leading-none font-semibold tracking-[-0.02em]">{Math.round(spentPct * 100)}%</span>
              <span className="mt-0.5 text-[10px] text-muted">{t('tuần này', 'used')}</span>
            </ProgressRing>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">{t('Ngân sách', 'Budget')}</span>
                <MoneyText value={weekBudget} className="font-semibold text-ink" />
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-muted">{t('Đã chi đi chợ', 'Grocery spend')}</span>
                <MoneyText value={spent} className="font-semibold text-ink" />
              </div>
              <div className="flex items-center justify-between border-t border-ink/[0.06] pt-2 text-[13.5px]">
                <span className="font-medium text-herb">{t('Còn dư', 'Surplus')}</span>
                <MoneyText value={remaining} sign={remaining > 0} className="text-[15px] font-semibold text-herb" />
              </div>
            </div>
          </div>

          {transfer === 'done' ? (
            <div className="animate-fade-up space-y-3">
              <div className="flex items-center justify-center gap-2 rounded-[16px] bg-herb-wash py-3 text-[14px] font-semibold text-herb">
                <Check size={16} strokeWidth={2.4} className="animate-pop" /> {t('Đã ghi phần dư vào sổ tiết kiệm', 'Surplus logged to savings')}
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
                    {t('Ghi', 'Log')} <MoneyText value={remaining} sign className="text-herb" /> {t('vào sổ tiết kiệm?', 'to savings ledger?')}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {t(
                      'Hãy tự chuyển số tiền này sang tài khoản tiết kiệm của bạn. Savory chỉ ghi nhận vào sổ cái.',
                      'Transfer this amount to your own bank savings. Savory records it in your personal ledger.',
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
                  {transfer === 'moving' ? t('Đang ghi…', 'Saving…') : t('Xác nhận chuyển', 'Confirm')}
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
              {t('Chuyển phần dư vào tiết kiệm', 'Log Surplus to Savings')}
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
                <span className="tabular rounded-full bg-ink/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-ink/70">
                  {wallet.transactions.length} {t('giao dịch', 'entries')}
                </span>
              )
            }
          >
            {t('Lịch sử sổ cái', 'Ledger History')}
          </SectionTitle>
          <Card padding="none" className="divide-y divide-ink/[0.05] overflow-hidden">
            {wallet.transactions.length === 0 ? (
              <p className="px-4 py-7 text-center text-[13px] text-muted">{t('Chưa có giao dịch nào được ghi sổ.', 'No ledger entries recorded yet.')}</p>
            ) : (
              wallet.transactions.map((tx, i) => {
                const saving = tx.kind === 'tiet_kiem'
                const isToday = tx.date === 'Hôm nay'
                return (
                  <div key={tx.id} className={cn('flex items-center gap-3 px-4 py-3.5 transition-colors', i === 0 && isToday && 'animate-fade-up bg-herb-wash/45')}>
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]',
                        saving ? 'bg-herb-wash text-herb' : 'bg-cream text-ink/75',
                      )}
                    >
                      {saving ? <ArrowDownLeft size={18} strokeWidth={2} /> : <ArrowUpRight size={18} strokeWidth={2} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-medium text-ink">{trTxLabel(tx.label, lang)}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted">
                        <span>{isToday ? t('Hôm nay', 'Today') : tx.date}</span>
                        <span className="h-1 w-1 rounded-full bg-ink/20" />
                        <span className={saving ? 'font-medium text-herb' : 'text-muted'}>{saving ? t('Tiết kiệm', 'Savings') : t('Đi chợ', 'Groceries')}</span>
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
