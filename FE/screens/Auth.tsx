'use client'

import { useState, type ReactNode } from 'react'
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, ShieldCheck, User, Zap } from 'lucide-react'
import { images } from '@/data/mock'
import { Button, ErrorBox } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { LanguageToggle, useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

type Mode = 'login' | 'register'

interface Props {
  session: { name: string; email: string } | null
  onLogin: (email: string, password: string) => string | null
  onRegister: (name: string, email: string, password: string) => string | null
  onDemo: () => void
  onContinue: () => void
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function Field({ icon, error, children }: { icon: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div>
      <label
        className={cn(
          'flex h-13 items-center gap-3 rounded-full border bg-white px-5 transition-all focus-within:shadow-[0_0_0_4px_rgba(232,76,43,0.14)]',
          error ? 'border-alert/60' : 'border-ink/[0.08] focus-within:border-terra',
        )}
      >
        <span className="text-muted">{icon}</span>
        {children}
      </label>
      {error && <p className="mt-1.5 px-5 text-[12px] text-alert">{error}</p>}
    </div>
  )
}

export function AuthScreen({ session, onLogin, onRegister, onDemo, onContinue }: Props) {
  const { t } = useLang()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')

  const switchMode = (m: Mode) => {
    setMode(m)
    setErrors({})
    setFormError('')
  }

  const submit = () => {
    const e: Record<string, string> = {}
    if (!EMAIL_RE.test(email.trim())) e.email = t('Email chưa đúng định dạng, ví dụ: ban@gmail.com', 'Invalid email format, e.g. you@gmail.com')
    if (password.length < 6) e.password = t('Mật khẩu cần ít nhất 6 ký tự.', 'Password must be at least 6 characters.')
    if (mode === 'register' && !consent) e.consent = t('Vui lòng đồng ý để Savory xử lý dữ liệu ăn uống.', 'Please agree to let Savory process your dietary preferences.')
    setErrors(e)
    setFormError('')
    if (Object.keys(e).length) return
    const err = mode === 'login' ? onLogin(email, password) : onRegister(name, email, password)
    if (err) setFormError(err)
  }

  const inputCls = 'h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/70'

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="relative h-[210px] shrink-0 overflow-hidden">
        <img src={images.comnha} alt="Savory" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cream via-cream/20 to-black/10" />
        <div className="absolute top-3 right-3 z-10">
          <LanguageToggle compact className="bg-white/90 backdrop-blur-md" />
        </div>
      </div>
      <div className="relative -mt-12 flex flex-1 flex-col px-5 pb-6">
        <Logo />
        <h1 className="mt-3 text-[27px] leading-[1.16] font-semibold tracking-[-0.03em]">
          {mode === 'login' ? t('Chào mừng bạn quay lại.', 'Welcome back.') : t('Tạo tài khoản Savory.', 'Create your Savory account.')}
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
          {t('Lưu thực đơn, giỏ hàng và sổ tiết kiệm của cả nhà.', 'Save your weekly meal plans, grocery carts, and savings ledger.')}
        </p>

        {session && (
          <button type="button" onClick={onContinue} className="animate-fade-in mt-4 flex items-center gap-3 rounded-[20px] bg-white p-3 pl-4 text-left shadow-card">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-[13px] font-medium text-white">{session.name.slice(0, 2).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted">{t('Đang đăng nhập', 'Signed in')}</span>
              <span className="block truncate text-[14px] font-medium">{session.email}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-terra-wash px-3 py-1.5 text-[13px] font-medium text-terra-dark">
              {t('Tiếp tục', 'Continue')} <ArrowRight size={14} strokeWidth={1.8} />
            </span>
          </button>
        )}

        <div className="mt-5 flex rounded-full bg-white p-1 shadow-card" role="tablist" aria-label={t('Đăng nhập hoặc đăng ký', 'Sign in or Sign up')}>
          {(['login', 'register'] as Mode[]).map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={cn('h-10 flex-1 rounded-full text-[14px] font-medium transition-all duration-300', mode === m ? 'bg-ink text-white' : 'text-muted')}
            >
              {m === 'login' ? t('Đăng nhập', 'Sign in') : t('Đăng ký', 'Sign up')}
            </button>
          ))}
        </div>

        <form
          className="mt-4 space-y-2.5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {mode === 'register' && (
            <Field icon={<User size={17} strokeWidth={1.6} />}>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Tên hiển thị (không bắt buộc)', 'Display name (optional)')} autoComplete="name" className={inputCls} />
            </Field>
          )}
          <Field icon={<Mail size={17} strokeWidth={1.6} />} error={errors.email}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={inputCls} />
          </Field>
          <Field icon={<Lock size={17} strokeWidth={1.6} />} error={errors.password}>
            <input
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('Mật khẩu (ít nhất 6 ký tự)', 'Password (min. 6 characters)')}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className={inputCls}
            />
            <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? t('Ẩn mật khẩu', 'Hide password') : t('Hiện mật khẩu', 'Show password')} className="text-muted hover:text-ink">
              {showPw ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
            </button>
          </Field>

          {mode === 'register' && (
            <div>
              <button
                type="button"
                role="checkbox"
                aria-checked={consent}
                onClick={() => setConsent(!consent)}
                className={cn('flex w-full items-start gap-3 rounded-[18px] bg-white p-3.5 text-left shadow-card', errors.consent && 'ring-1 ring-alert/60')}
              >
                <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-all', consent ? 'border-terra bg-terra text-white' : 'border-ink/20')}>
                  {consent && <Check size={13} strokeWidth={2.8} className="animate-pop" />}
                </span>
                <span className="text-[12px] leading-relaxed text-ink/80">
                  {t('Tôi đồng ý để Savory xử lý dữ liệu ăn uống của gia đình.', 'I agree to let Savory process my household dietary preferences.')}{' '}
                  <span className="text-muted">{t('Thông tin được ẩn danh trước khi gửi tới AI.', 'Data is anonymized before sending to AI.')}</span>
                </span>
              </button>
              {errors.consent && <p className="mt-1.5 px-4 text-[12px] text-alert">{errors.consent}</p>}
            </div>
          )}

          {formError && <ErrorBox title={mode === 'login' ? t('Không đăng nhập được', 'Sign in failed') : t('Không tạo được tài khoản', 'Sign up failed')} message={formError} />}

          <Button block size="lg" variant="dark" type="submit" className="!mt-4">
            {mode === 'login' ? t('Đăng nhập', 'Sign in') : t('Tạo tài khoản & bắt đầu', 'Create account & start')}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[12px] text-muted">
          <span className="h-px flex-1 bg-ink/10" /> {t('hoặc', 'or')} <span className="h-px flex-1 bg-ink/10" />
        </div>
        <Button block size="lg" variant="soft" onClick={onDemo} icon={<Zap size={16} strokeWidth={1.9} />}>
          {t('Dùng thử nhanh (tài khoản demo)', 'Quick Try (Demo Account)')}
        </Button>

        <p className="mt-auto flex items-start gap-1.5 pt-6 text-[11px] leading-relaxed text-muted">
          <ShieldCheck size={13} strokeWidth={1.8} className="mt-px shrink-0" />
          <span className="min-w-0 flex-1">
            {t('Savory không giữ tiền của bạn. Dữ liệu được mã hoá và chỉ dùng để gợi ý món ăn.', 'Savory never holds your money. Data is encrypted and used strictly for meal recommendations.')}
          </span>
        </p>
      </div>
    </div>
  )
}
