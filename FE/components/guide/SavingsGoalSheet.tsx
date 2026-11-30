'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Minus, Plus, Target } from 'lucide-react'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

const STEP = 50_000
const MAX = 1_000_000_000
const fmt = (n: number) => n.toLocaleString('vi-VN')
const parse = (s: string) => Math.min(MAX, Number(s.replace(/\D/g, '')) || 0)

/**
 * Sau tutorial: hỏi người dùng muốn để dành bao nhiêu.
 * Tự gõ số, hoặc bấm − / + (mỗi lần 50.000đ). Không có thanh kéo.
 */
export function SavingsGoalSheet({
  initialAmount,
  initialName,
  weeklySurplus,
  onSave,
  onLater,
}: {
  initialAmount: number
  initialName: string
  /** Phần dư dự kiến mỗi tuần, để ước tính bao lâu thì đủ mục tiêu */
  weeklySurplus: number
  onSave: (name: string, amount: number) => void
  onLater: () => void
}) {
  const { t } = useLang()
  const [amount, setAmount] = useState(initialAmount > 0 ? initialAmount : 2_000_000)
  const [text, setText] = useState(fmt(initialAmount > 0 ? initialAmount : 2_000_000))
  const [name, setName] = useState(initialName || t('Quỹ du lịch', 'Travel fund'))
  const [error, setError] = useState('')

  /** Cộng/trừ theo giá trị mới nhất, để bấm nhanh liên tiếp vẫn tính đủ từng lần. */
  const bump = (delta: number) => {
    setAmount((prev) => {
      const v = Math.max(0, Math.min(MAX, prev + delta))
      setText(fmt(v))
      return v
    })
    setError('')
  }
  const weeks = weeklySurplus > 0 && amount > 0 ? Math.ceil(amount / weeklySurplus) : null

  const save = () => {
    if (amount < STEP) return setError(t('Nhập mục tiêu từ 50.000đ trở lên.', 'Enter a goal of at least 50,000đ.'))
    if (!name.trim()) return setError(t('Đặt tên cho quỹ tiết kiệm.', 'Give your fund a name.'))
    onSave(name.trim(), amount)
  }

  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="fixed inset-0 z-[190] flex items-end justify-center bg-[rgba(28,26,24,0.66)] sm:items-center" role="dialog" aria-modal="true" aria-labelledby="goal-title">
      <div className="animate-sheet-up w-full max-w-[420px] rounded-t-[30px] bg-cream px-5 pt-6 pb-[max(20px,env(safe-area-inset-bottom))] text-ink sm:rounded-[30px]">
        <p className="text-[12px] font-bold text-brand-dark">{t('Bước cuối · Ví tiết kiệm', 'Last step · Savings wallet')}</p>
        <h2 id="goal-title" className="mt-1 text-[24px] leading-[1.2] font-bold tracking-[-0.03em]">
          {t('Bạn muốn để dành bao nhiêu?', 'How much do you want to save?')}
        </h2>

        <div className="mt-5 rounded-[22px] bg-white p-4 text-center">
          <p className="text-[13px] font-semibold">{t('Mục tiêu tiết kiệm', 'Savings goal')}</p>
          <div className="mt-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => bump(-STEP)}
              disabled={amount <= 0}
              aria-label={t('Giảm 50.000đ', 'Minus 50,000đ')}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream-deep transition-transform active:scale-95 disabled:opacity-40"
            >
              <Minus size={20} strokeWidth={2.4} />
            </button>
            <label className={cn('flex min-w-0 flex-1 items-center justify-center rounded-[16px] border-[1.5px] px-2 py-2.5', error ? 'border-alert' : 'border-brand')}>
              <input
                inputMode="numeric"
                value={text}
                onChange={(e) => {
                  const v = parse(e.target.value)
                  setAmount(v)
                  setText(e.target.value.replace(/\D/g, '') ? fmt(v) : '')
                  setError('')
                }}
                onBlur={() => setText(fmt(amount))}
                aria-label={t('Số tiền mục tiêu', 'Goal amount')}
                className="tabular w-full min-w-0 bg-transparent text-center text-[24px] font-bold tracking-[-0.02em] outline-none"
              />
              <span className="text-[20px] font-bold">đ</span>
            </label>
            <button
              type="button"
              onClick={() => bump(STEP)}
              aria-label={t('Tăng 50.000đ', 'Plus 50,000đ')}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform active:scale-95"
            >
              <Plus size={20} strokeWidth={2.4} />
            </button>
          </div>
          {error && <p className="mt-2 text-[13px] font-medium text-alert">{error}</p>}
          {weeks !== null && (
            <p className="mt-3 rounded-[14px] bg-brand-wash px-3 py-2.5 text-[13px]">
              {t('Đủ mục tiêu sau khoảng', 'Reach your goal in about')} <b className="font-bold text-brand-dark">{weeks} {t('tuần', weeks === 1 ? 'week' : 'weeks')}</b>
            </p>
          )}
        </div>

        <label className="mt-2.5 flex items-center gap-3 rounded-[20px] bg-white p-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-brand-wash text-brand">
            <Target size={18} strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-semibold">{t('Tên quỹ', 'Fund name')}</span>
            <input
              value={name}
              maxLength={40}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
              className="w-full bg-transparent text-[15px] font-bold outline-none"
            />
          </span>
        </label>

        <button type="button" onClick={save} className="mt-5 h-[52px] w-full rounded-full bg-brand text-[15px] font-semibold text-white transition-transform active:scale-[0.98]">
          {t('Lưu mục tiêu và bắt đầu', 'Save goal and start')}
        </button>
        <button type="button" onClick={onLater} className="mt-2 h-11 w-full rounded-full text-[14px] font-semibold">
          {t('Để sau', 'Later')}
        </button>
      </div>
    </div>,
    document.body,
  )
}
