'use client'

import { useState } from 'react'
import {
  Bookmark,
  Check,
  ChevronRight,
  Flame,
  Lock,
  LogOut,
  PencilLine,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'
import type { Profile, TasteProfile, Wallet as WalletType } from '@/lib/types'
import { LanguageToggle, useLang } from '@/state/LanguageContext'
import { trAllergen } from '@/lib/i18n/en'
import { Button, Card, MoneyText } from '@/components/ui'
import { cn } from '@/lib/format'
import { AppHeader, SectionTitle } from './parts'

interface Props {
  session: { email: string; name: string }
  profile: Profile | null
  taste: TasteProfile
  savedCount: number
  wallet: WalletType
  onUpdateName: (name: string) => void
  onEditProfile: () => void
  onRegeneratePlan: () => void
  onOpenSaved: () => void
  onResetDemo: () => void
  onLogout: () => void
  onDeleteAccount: () => void
}

export function ProfileScreen({
  session,
  profile,
  taste,
  savedCount,
  wallet,
  onUpdateName,
  onEditProfile,
  onRegeneratePlan,
  onOpenSaved,
  onResetDemo,
  onLogout,
  onDeleteAccount,
}: Props) {
  const { lang, t } = useLang()
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(session.name)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [resetToast, setResetToast] = useState(false)

  const ratingsCount = Object.keys(taste.ratings).length
  const initials = (session.name || session.email || 'SV').trim().slice(0, 2).toUpperCase()
  const isDemo = session.email === 'minhanh@savory.vn'

  const saveName = () => {
    const trimmed = nameInput.trim()
    if (trimmed) onUpdateName(trimmed)
    else setNameInput(session.name)
    setEditingName(false)
  }

  const handleReset = () => {
    onResetDemo()
    setResetToast(true)
    window.setTimeout(() => setResetToast(false), 2400)
  }

  return (
    <div className="pb-10">
      <AppHeader
        eyebrow={t('Tài khoản & hồ sơ', 'Account & profile')}
        title={t('Cá nhân', 'Profile')}
        right={<LanguageToggle compact />}
      />

      <div className="space-y-4 px-5">
        {/* 1. Account Identity Card */}
        <Card>
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-lime text-[18px] font-medium text-ink">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              {editingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveName()}
                    autoFocus
                    className="h-9 w-full rounded-[12px] bg-cream px-3 text-[14px] font-medium text-ink outline-none ring-1 ring-ink/20"
                    placeholder="Tên hiển thị"
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    aria-label="Lưu tên"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-ink text-white"
                  >
                    <Check size={16} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-[20px] font-medium tracking-[-0.02em] text-ink">{session.name}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(session.name)
                      setEditingName(true)
                    }}
                    aria-label="Đổi tên hiển thị"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink"
                  >
                    <PencilLine size={14} strokeWidth={1.8} />
                  </button>
                </div>
              )}
              <p className="truncate text-[13px] text-muted">{session.email}</p>
              <span
                className={cn(
                  'mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                  isDemo ? 'bg-sand text-ink' : 'bg-lime text-ink',
                )}
              >
                <Sparkles size={11} />
                {isDemo ? t('Tài khoản dùng thử mẫu', 'Demo account') : t('Thành viên Savory', 'Savory Member')}
              </span>
            </div>
          </div>

          {/* 3 Compact Activity Metrics */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-ink/[0.06] border-t border-ink/[0.06] pt-3.5 text-center">
            <button type="button" onClick={onOpenSaved} className="group px-1">
              <p className="tabular flex items-center justify-center gap-1 text-[17px] font-semibold text-ink group-hover:text-ink">
                <Bookmark size={14} className="text-ink" /> {savedCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{t('Món đã lưu', 'Saved')}</p>
            </button>
            <div className="px-1">
              <p className="tabular flex items-center justify-center gap-1 text-[17px] font-semibold text-ink">
                <Star size={14} className="fill-sand-deep text-sand-deep" /> {ratingsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{t('Đã chấm sao', 'Rated')}</p>
            </div>
            <div className="px-1">
              <p className="tabular flex items-center justify-center gap-1 text-[17px] font-semibold text-ink">
                <Flame size={14} className="text-ink" /> {wallet.streakWeeks}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{t('Tuần tiết kiệm', 'Saving weeks')}</p>
            </div>
          </div>
        </Card>

        {/* 2. Family Profile & Budget Settings */}
        <div>
          <SectionTitle>{t('Hồ sơ gia đình & Savory AI', 'Family Profile & Savory AI')}</SectionTitle>
          <Card padding="none" className="divide-y divide-ink/[0.06] overflow-hidden">
            {profile ? (
              <div className="space-y-3 p-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[20px] bg-sand p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                      <Users size={13} className="text-ink/60" /> {t('Thành viên', 'Household')}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">
                      {profile.adults} {t('lớn', 'adults')}
                      {profile.children > 0 ? ` · ${profile.children} ${t('bé', 'kids')}` : ''}
                    </p>
                  </div>
                  <div className="rounded-[20px] bg-sand p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                      <Wallet size={13} className="text-ink/60" /> {t('Ngân sách tuần', 'Weekly budget')}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold text-ink">
                      <MoneyText value={profile.weeklyBudget} />
                    </p>
                  </div>
                </div>

                {profile.allergies.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] text-muted">{t('Chặn dị ứng:', 'Blocked allergens:')}</span>
                    {profile.allergies.map((a) => (
                      <span key={a} className="rounded-full bg-alert-wash px-2.5 py-0.5 text-[11.5px] font-medium text-alert">
                        {trAllergen(a, lang)}
                      </span>
                    ))}
                  </div>
                )}

                {(taste.aiSummary || taste.aiSummaryEn) && (
                  <div className="rounded-[14px] bg-mint px-3 py-2.5 text-[12.5px] leading-relaxed text-ink/85">
                    <span className="font-semibold text-ink">{t('Khẩu vị AI:', 'AI Palate:')} </span>
                    {lang === 'en' ? taste.aiSummaryEn || taste.aiSummary : taste.aiSummary}
                  </div>
                )}

                {taste.traits.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] text-muted">{t('AI đã học tránh:', 'AI avoids:')}</span>
                    {taste.traits.slice(0, 3).map((tr) => (
                      <span key={tr} className="rounded-full bg-cream px-2.5 py-0.5 text-[11.5px] font-medium text-ink">
                        {tr}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 text-[13px] text-muted">
                {t(
                  'Bạn chưa khai báo hồ sơ gia đình. Hãy thiết lập 5 bước để Savory AI lên thực đơn chuẩn khẩu vị.',
                  'Complete the 5-step household setup so Savory AI can plan meals tailored to your family.',
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onEditProfile}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px] font-medium text-ink transition-colors hover:bg-cream/70"
            >
              <span className="inline-flex items-center gap-2.5">
                <PencilLine size={16} strokeWidth={1.8} className="text-ink" />
                {profile ? t('Chỉnh sửa hồ sơ gia đình (5 bước)', 'Edit family profile (5 steps)') : t('Thiết lập hồ sơ gia đình ngay', 'Set up family profile')}
              </span>
              <ChevronRight size={16} className="text-muted" />
            </button>

            {profile && (
              <button
                type="button"
                onClick={onRegeneratePlan}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px] font-medium text-ink transition-colors hover:bg-cream/70"
              >
                <span className="inline-flex items-center gap-2.5">
                  <RefreshCw size={16} strokeWidth={1.8} className="text-ink" />
                  {t('Tạo lại thực đơn tuần với Savory AI', 'Regenerate weekly plan with AI')}
                </span>
                <ChevronRight size={16} className="text-muted" />
              </button>
            )}
          </Card>
        </div>

        {/* 3. Privacy & Compliance */}
        <div>
          <SectionTitle>{t('Quyền riêng tư & An toàn', 'Privacy & Safety')}</SectionTitle>
          <Card className="space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={18} strokeWidth={1.7} className="mt-0.5 shrink-0 text-ink/70" />
              <p className="text-[12.5px] leading-relaxed text-muted">
                <strong className="font-medium text-ink">{t('Savory không giữ tiền.', 'Savory never holds your money.')}</strong>{' '}
                {t(
                  'Bạn duyệt thanh toán trong MoMo, tiền được trích từ ví MoMo của bạn. Savory lo phần còn lại (đặt hàng, giao hàng) và chuyển phần dư về sổ tiết kiệm MoMo của bạn, không tự rút tiền. Bản thử nghiệm: MoMo chưa có sandbox thanh toán nên Savory dùng SePay để mô phỏng.',
                  'You approve each payment in MoMo and it is debited from your MoMo wallet. Savory handles the rest (ordering, delivery) and moves the surplus back to your MoMo savings, never withdrawing on its own. Pilot: MoMo has no payment sandbox, so Savory simulates it with SePay.',
                )}
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock size={18} strokeWidth={1.7} className="mt-0.5 shrink-0 text-ink/70" />
              <p className="text-[12.5px] leading-relaxed text-muted">
                <strong className="font-medium text-ink">{t('Bảo vệ dữ liệu cá nhân.', 'Personal data protection.')}</strong>{' '}
                {t(
                  'Thông tin dị ứng, khẩu vị chỉ phục vụ gợi ý thực đơn và bạn có thể xoá toàn bộ bất cứ lúc nào.',
                  'Allergy and taste info is used solely for meal planning and can be deleted anytime.',
                )}
              </p>
            </div>
          </Card>
        </div>

        {/* 4. Session & Danger Zone */}
        <div className="space-y-2.5 pt-1">
          {resetToast && (
            <p className="animate-fade-in rounded-[14px] bg-lime px-3.5 py-2.5 text-center text-[12.5px] font-medium text-ink">
              {t('Đã khôi phục dữ liệu mẫu mặc định.', 'Default demo data restored.')}
            </p>
          )}

          <Button block size="md" variant="secondary" onClick={handleReset} icon={<RotateCcw size={15} strokeWidth={1.8} />}>
            {t('Đặt lại dữ liệu mẫu', 'Reset demo data')}
          </Button>

          <Button
            block
            size="md"
            variant="ghost"
            onClick={onLogout}
            icon={<LogOut size={16} strokeWidth={1.8} />}
            className="bg-alert-wash text-alert hover:bg-alert-wash/80"
          >
            {t('Đăng xuất khỏi tài khoản', 'Sign out')}
          </Button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex w-full items-center justify-center gap-1.5 py-2.5 text-[12.5px] font-medium text-muted transition-colors hover:text-alert"
            >
              <Trash2 size={14} /> {t('Xoá tài khoản & toàn bộ dữ liệu cá nhân', 'Delete account & all personal data')}
            </button>
          ) : (
            <div className="animate-fade-in rounded-[20px] border border-alert/25 bg-alert-wash/60 p-4 text-center">
              <p className="text-[13px] font-medium text-ink">
                {t('Xoá vĩnh viễn hồ sơ, thực đơn và lịch sử tiết kiệm của tài khoản này?', 'Permanently delete profile, meal plans, and savings history?')}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button block size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>
                  {t('Huỷ', 'Cancel')}
                </Button>
                <button
                  type="button"
                  onClick={onDeleteAccount}
                  className="inline-flex h-9 w-full items-center justify-center rounded-full bg-alert px-3 text-[13px] font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-90"
                >
                  {t('Xác nhận xoá', 'Confirm delete')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
