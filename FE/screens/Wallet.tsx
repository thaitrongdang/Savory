import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Check, Flame, Loader2, Lock, LogOut, PencilLine, PiggyBank, ShieldCheck, Trash2 } from 'lucide-react'
import type { Wallet } from '@/lib/types'
import { Button, Card, IconBadge, MoneyText } from '@/components/ui'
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

export function WalletScreen({ wallet, weekBudget, spent, remaining: remainingProp, error, transfer, onRequestTransfer, onConfirmTransfer, onCancelTransfer, account, onLogout, onDeleteData, onEditProfile, onStartNewWeek, focus }: Props) {
  const { lang, t } = useLang()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const remaining = remainingProp ?? Math.max(0, weekBudget - spent)
  const goalPct = Math.min(1, wallet.savingsBalance / wallet.goalAmount)
  const spentPct = Math.min(1, spent / Math.max(1, weekBudget))

  return (
    <div className="pb-6">
      <AppHeader
        eyebrow={t('Sổ tiết kiệm cá nhân', 'Personal savings ledger')}
        title={t('Ví', 'Wallet')}
        right={
          onEditProfile && (
            <button type="button" onClick={onEditProfile} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium shadow-card transition-colors hover:bg-cream-deep">
              <PencilLine size={15} strokeWidth={1.8} /> {t('Hồ sơ', 'Profile')}
            </button>
          )
        }
      />
      <div className="space-y-5 px-5">
        <div className="relative overflow-hidden rounded-[28px] bg-slate-deep p-5 text-white">
          <div className="pointer-events-none absolute -top-20 -right-12 h-52 w-52 rounded-full bg-herb/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-44 w-44 rounded-full bg-terra/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium">{t('Sổ tiết kiệm cá nhân', 'Personal Savings Ledger')}</p>
                <p className="text-[11px] text-white/50">{t('Sổ cái ứng dụng', 'In-app non-custodial ledger')}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[12px] text-white/85">
                <Flame size={12} strokeWidth={1.8} className="text-terra" /> {wallet.streakWeeks} {t('tuần liên tiếp', 'week streak')}
              </span>
            </div>
            <MoneyText value={wallet.savingsBalance} animate duration={1200} className="mt-4 block text-[38px] leading-none font-semibold tracking-[-0.03em]" />
            <div className="mt-5">
              <div className="flex justify-between text-[12px] text-white/60">
                <span>{t(wallet.goalName, 'Da Lat Family Trip Fund')}</span>
                <span className="tabular">
                  {Math.round(goalPct * 100)}% · <MoneyText value={wallet.goalAmount} />
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-herb to-[#4ade80] transition-all duration-[1200ms]" style={{ width: `${goalPct * 100}%` }} />
              </div>
            </div>
            <p className="mt-4 flex items-start gap-1.5 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-white/55">
              <ShieldCheck size={13} strokeWidth={1.8} className="mt-px shrink-0 text-[#4ade80]" />
              <span>
                {t(
                  'Savory không giữ tiền của bạn. Đây là sổ ghi chép — tiền vẫn nằm trong tài khoản ngân hàng của bạn.',
                  'Savory never holds your funds. This is a tracking ledger — your money stays in your own bank account.',
                )}
              </span>
            </p>
          </div>
        </div>

        <Card className={focusCls(focus, 'transfer')}>
          <p className="text-[15px] font-semibold tracking-[-0.01em]">{t('Ngân sách tuần này', 'This Week’s Budget')}</p>
          <div className="mt-3 grid grid-cols-3 divide-x divide-ink/[0.06] rounded-[16px] bg-cream py-3">
            {[
              { l: t('Ngân sách', 'Budget'), v: weekBudget, c: 'text-ink' },
              { l: t('Đã chi', 'Spent'), v: spent, c: 'text-ink' },
              { l: t('Còn dư', 'Surplus'), v: remaining, c: 'text-herb' },
            ].map((x) => (
              <div key={x.l} className="px-2 text-center">
                <p className="text-[11px] text-muted">{x.l}</p>
                <MoneyText value={x.v} className={cn('text-[15px] font-semibold', x.c)} />
              </div>
            ))}
          </div>
          <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full">
            <span className="h-full rounded-l-full bg-ink/80" style={{ width: `${spentPct * 100}%` }} />
            <span className="h-full flex-1 rounded-r-full bg-herb" />
          </div>

          {transfer === 'done' ? (
            <div className="animate-fade-up mt-4 space-y-3">
              <div className="flex items-center justify-center gap-2 rounded-full bg-herb-wash py-3 text-[15px] font-medium text-herb">
                <Check size={17} strokeWidth={2.2} className="animate-pop" /> {t('Đã ghi phần dư vào sổ tiết kiệm', 'Surplus logged to savings')}
              </div>
              {onStartNewWeek && (
                <div className="rounded-[20px] bg-cream p-4">
                  <p className="text-[14px] font-semibold text-ink">
                    {t('Hoàn tất tuần này! Sẵn sàng cho tuần mới?', 'Week complete! Ready for next week?')}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {t(
                      'Savory giữ nguyên sổ tiết kiệm & khẩu vị AI đã học, chỉ làm mới thực đơn và ngân sách cho tuần kế tiếp.',
                      'Savory keeps your savings & learned AI taste profile, resetting only next week’s plan and budget.',
                    )}
                  </p>
                  <div className="mt-3 space-y-2">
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
            <div className="animate-fade-up mt-4 rounded-[18px] border border-ink/10 bg-white p-4">
              <div className="flex items-start gap-3">
                <IconBadge icon={PiggyBank} tone="herb" size={40} />
                <div>
                  <p className="text-[15px] font-semibold">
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
            <Button block size="lg" variant="dark" className={cn('mt-4', focusCls(focus, 'transfer-btn'))} onClick={onRequestTransfer} data-guide="transfer" icon={<PiggyBank size={17} strokeWidth={1.8} />}>
              {t('Chuyển phần dư vào tiết kiệm', 'Log Surplus to Savings')}
            </Button>
          ) : (
            <p className="mt-4 rounded-[14px] bg-amber-wash px-4 py-3 text-center text-[13px] text-amber">
              {t('Tuần này chưa có phần dư để chuyển.', 'No surplus remaining this week.')}
            </p>
          )}
          {error ? <p className="mt-3 rounded-[14px] bg-alert-wash px-4 py-3 text-[13px] text-alert">{error}</p> : null}
        </Card>

        <div>
          <SectionTitle>{t('Lịch sử sổ cái', 'Ledger History')}</SectionTitle>
          <Card padding="none" className="divide-y divide-ink/[0.06]">
            {wallet.transactions.length === 0 ? (
              <p className="px-4 py-6 text-center text-[13px] text-muted">{t('Chưa có giao dịch nào được ghi sổ.', 'No ledger entries recorded yet.')}</p>
            ) : (
              wallet.transactions.map((tx, i) => {
                const saving = tx.kind === 'tiet_kiem'
                return (
                  <div key={tx.id} className={cn('flex items-center gap-3 px-4 py-3.5', i === 0 && tx.date === 'Hôm nay' && 'animate-fade-up bg-herb-wash/50')}>
                    <IconBadge icon={saving ? ArrowDownLeft : ArrowUpRight} tone={saving ? 'herb' : 'neutral'} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px]">{trTxLabel(tx.label, lang)}</span>
                      <span className="block text-[12px] text-muted">{tx.date === 'Hôm nay' ? t('Hôm nay', 'Today') : tx.date}</span>
                    </span>
                    <MoneyText value={tx.amount} sign className={cn('text-[15px] font-medium', saving ? 'text-herb' : 'text-ink')} />
                  </div>
                )
              })
            )}
          </Card>
        </div>

        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <IconBadge icon={Lock} tone="info" size={40} />
            <div className="min-w-0">
              <p className="text-[15px] font-semibold tracking-[-0.01em]">{t('Tài khoản & quyền riêng tư', 'Account & Privacy')}</p>
              <p className="truncate text-[12px] text-muted">{account?.email ?? t('Chưa đăng nhập', 'Not signed in')}</p>
            </div>
          </div>
          <p className="text-[13px] leading-relaxed text-ink/75">
            {t(
              'Savory tuân thủ Luật Bảo vệ dữ liệu cá nhân: dữ liệu ăn uống được mã hoá, ẩn danh trước khi gửi tới AI, và bạn có quyền xem, sửa hoặc xoá bất cứ lúc nào.',
              'Savory complies with Vietnam’s Personal Data Protection Law: dietary data is encrypted, anonymized before AI processing, and you can view, edit, or delete it anytime.',
            )}
          </p>
          {confirmDelete ? (
            <div className="animate-fade-up rounded-[18px] bg-alert-wash p-4">
              <p className="text-[14px] font-semibold text-alert">{t('Xoá vĩnh viễn dữ liệu cá nhân?', 'Permanently delete personal data?')}</p>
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
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={onLogout} icon={<LogOut size={15} strokeWidth={1.8} />}>
                {t('Đăng xuất', 'Sign out')}
              </Button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-[14px] font-medium text-alert ring-1 ring-alert/30 transition-colors hover:bg-alert-wash"
              >
                <Trash2 size={15} strokeWidth={1.8} /> {t('Xoá dữ liệu cá nhân', 'Delete my data')}
              </button>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
