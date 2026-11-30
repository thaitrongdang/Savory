'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useLang } from '@/state/LanguageContext'
import { MAX_COOK_DAYS, isPickable, normalizeCookDates, todayIso } from '@/lib/cookDates'
import { cn } from '@/lib/format'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

/**
 * Bảng chọn ngày nấu kiểu lịch tháng: chọn tự do bất kỳ ngày nào từ hôm nay tới 13 ngày sau,
 * không cần liên tiếp, tối đa 7 ngày. Đủ 7 thì các ngày khác mờ đi; bỏ một ngày thì sáng lại.
 */
export function CookDatePicker({ value, onDone, onClose }: { value: string[]; onDone: (dates: string[]) => void; onClose: () => void }) {
  const { lang, t } = useLang()
  const [picked, setPicked] = useState<string[]>(() => normalizeCookDates(value))
  const today = todayIso()
  const [month, setMonth] = useState(today.slice(0, 7))
  const full = picked.length >= MAX_COOK_DAYS

  const [y, m] = month.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const lead = (first.getUTCDay() + 6) % 7
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const shift = (n: number) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7))
  // Chỉ lật tới các tháng có ngày được chọn (khung 14 ngày có thể vắt sang tháng sau).
  const canPrev = month > today.slice(0, 7)
  const lastPickable = new Date(`${today}T00:00:00Z`)
  lastPickable.setUTCDate(lastPickable.getUTCDate() + 13)
  const canNext = month < lastPickable.toISOString().slice(0, 7)
  const label = lang === 'en' ? first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : `Tháng ${m}, ${y}`

  const toggleDate = (iso: string) =>
    setPicked((p) => (p.includes(iso) ? p.filter((d) => d !== iso) : p.length >= MAX_COOK_DAYS ? p : normalizeCookDates([...p, iso])))

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-[rgba(28,26,24,0.55)]" role="dialog" aria-modal="true" aria-label={t('Chọn ngày nấu', 'Pick cooking days')}>
      <button type="button" aria-label={t('Đóng', 'Close')} className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className="animate-sheet-up relative w-full rounded-t-[30px] bg-cream px-5 pt-5 pb-[max(20px,env(safe-area-inset-bottom))] text-ink">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label={t('Tháng trước', 'Previous month')} className="flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-25">
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
          <h2 className="text-[19px] font-bold tracking-[-0.02em] capitalize">{label}</h2>
          <div className="flex items-center">
            <button type="button" onClick={() => shift(1)} disabled={!canNext} aria-label={t('Tháng sau', 'Next month')} className="flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-25">
              <ChevronRight size={18} strokeWidth={2.2} />
            </button>
            <button type="button" onClick={onClose} aria-label={t('Đóng', 'Close')} className="flex h-9 w-9 items-center justify-center rounded-full">
              <X size={18} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 text-center text-[12px] font-semibold">
          {(lang === 'en' ? WEEKDAYS_EN : WEEKDAYS).map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-y-1.5 text-center">
          {Array.from({ length: lead }).map((_, i) => (
            <span key={`l${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const iso = `${month}-${String(i + 1).padStart(2, '0')}`
            const on = picked.includes(iso)
            const pickable = isPickable(iso)
            const canAdd = pickable && !on && !full
            return (
              <div key={iso} className="flex h-10 items-center justify-center">
                <button
                  type="button"
                  disabled={!on && !canAdd}
                  aria-pressed={on}
                  onClick={() => toggleDate(iso)}
                  className={cn(
                    'tabular flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-semibold transition-colors',
                    on && 'bg-brand text-white',
                    canAdd && 'text-brand-dark shadow-[inset_0_0_0_1.5px_var(--color-brand)]',
                    !on && !canAdd && 'text-ink/25',
                    iso === today && !on && 'underline underline-offset-4',
                  )}
                >
                  {i + 1}
                </button>
              </div>
            )
          })}
        </div>

        <p className="mt-4 text-center text-[13px]">
          {full ? (
            <>
              <b className="font-bold text-brand-dark">{t('Đủ 7 ngày nấu', '7 cooking days')}</b> · {t('bỏ chọn một ngày để đổi', 'untick a day to change')}
            </>
          ) : (
            t(`Đã chọn ${picked.length}/${MAX_COOK_DAYS} ngày nấu`, `${picked.length}/${MAX_COOK_DAYS} cooking days picked`)
          )}
        </p>
        <button
          type="button"
          disabled={picked.length === 0}
          onClick={() => onDone(picked)}
          className="mt-4 h-[50px] w-full rounded-full bg-brand text-[15px] font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-40"
        >
          {t(`Xong · ${picked.length} ngày`, `Done · ${picked.length} days`)}
        </button>
      </div>
    </div>
  )
}
