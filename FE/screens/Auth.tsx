'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, User, Zap } from 'lucide-react'
import { images } from '@/data/mock'
import { Button, ErrorBox } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { LanguageToggle, useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'

type Mode = 'login' | 'register'

interface Props {
  session: { name: string; email: string } | null
  /** Trả về thông báo lỗi, hoặc null khi thành công. */
  onLogin: (email: string, password: string, remember: boolean) => Promise<string | null>
  onRegister: (name: string, email: string, password: string, remember: boolean) => Promise<string | null>
  /** Chuyển sang trang Google; chỉ trả về khi có lỗi. */
  onGoogle?: (remember: boolean) => Promise<string | null>
  onDemo: () => void
  onContinue: () => void
  /** Lỗi từ bên ngoài form, ví dụ quay về từ Google thất bại. */
  initialError?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
/** Chỉ lưu email (không bao giờ lưu mật khẩu) để lần sau điền sẵn khi chọn "Ghi nhớ đăng nhập". */
const LAST_EMAIL_KEY = 'savory:last-email'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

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

export function AuthScreen({ session, onLogin, onRegister, onGoogle, onDemo, onContinue, initialError = '' }: Props) {
  const { t } = useLang()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [consent, setConsent] = useState(false)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState<'form' | 'google' | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState(initialError)

  useEffect(() => {
    try {
      const last = localStorage.getItem(LAST_EMAIL_KEY)
      if (last) setEmail((cur) => cur || last)
    } catch {
      /* storage disabled */
    }
  }, [])
  useEffect(() => {
    if (initialError) setFormError(initialError)
  }, [initialError])

  const switchMode = (m: Mode) => {
    setMode(m)
    setErrors({})
    setFormError('')
  }

  const rememberEmail = (value: string) => {
    try {
      if (remember) localStorage.setItem(LAST_EMAIL_KEY, value.trim().toLowerCase())
      else localStorage.removeItem(LAST_EMAIL_KEY)
    } catch {
      /* storage disabled */
    }
  }

  const submit = async () => {
    if (busy) return
    const e: Record<string, string> = {}
    if (mode === 'register' && name.trim().length < 2) e.name = t('Vui lòng nhập họ và tên (ít nhất 2 ký tự).', 'Please enter your full name (at least 2 characters).')
    if (!EMAIL_RE.test(email.trim())) e.email = t('Email chưa đúng định dạng, ví dụ: ban@gmail.com', 'Invalid email format, e.g. you@gmail.com')
    if (password.length < 6) e.password = t('Mật khẩu cần ít nhất 6 ký tự.', 'Password must be at least 6 characters.')
    if (mode === 'register' && !consent) e.consent = t('Vui lòng đồng ý để Savory xử lý dữ liệu ăn uống.', 'Please agree to let Savory process your dietary preferences.')
    setErrors(e)
    setFormError('')
    if (Object.keys(e).length) return
    setBusy('form')
    const err = mode === 'login' ? await onLogin(email, password, remember) : await onRegister(name, email, password, remember)
    setBusy(null)
    if (err) setFormError(err)
    else rememberEmail(email)
  }

  const google = async () => {
    if (!onGoogle || busy) return
    setFormError('')
    setBusy('google')
    const err = await onGoogle(remember)
    // Thành công thì trình duyệt đã chuyển sang Google; chỉ dừng chờ khi có lỗi.
    if (err) {
      setBusy(null)
      setFormError(err)
    }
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
            <Field icon={<User size={17} strokeWidth={1.6} />} error={errors.name}>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Họ và tên', 'Full name')} autoComplete="name" className={inputCls} />
            </Field>
          )}
          <Field icon={<Mail size={17} strokeWidth={1.6} />} error={errors.email}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('Gmail / Email', 'Gmail / Email')} autoComplete="email" className={inputCls} />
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

          <button
            type="button"
            role="checkbox"
            aria-checked={remember}
            onClick={() => setRemember(!remember)}
            className="flex items-center gap-2.5 px-2 pt-1 text-left text-[13px] text-ink/80"
          >
            <span className={cn('flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-2 transition-all', remember ? 'border-terra bg-terra text-white' : 'border-ink/20')}>
              {remember && <Check size={12} strokeWidth={2.8} className="animate-pop" />}
            </span>
            {t('Ghi nhớ đăng nhập trên máy này', 'Keep me signed in on this device')}
          </button>

          {formError && <ErrorBox title={mode === 'login' ? t('Không đăng nhập được', 'Sign in failed') : t('Không tạo được tài khoản', 'Sign up failed')} message={formError} />}

          <Button block size="lg" variant="dark" type="submit" className="!mt-4" disabled={!!busy} icon={busy === 'form' ? <Loader2 size={16} className="animate-spin" /> : undefined}>
            {busy === 'form'
              ? t('Đang xử lý…', 'Working…')
              : mode === 'login'
                ? t('Đăng nhập', 'Sign in')
                : t('Tạo tài khoản & bắt đầu', 'Create account & start')}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[12px] text-muted">
          <span className="h-px flex-1 bg-ink/10" /> {t('hoặc', 'or')} <span className="h-px flex-1 bg-ink/10" />
        </div>
        {onGoogle && (
          <Button
            block
            size="lg"
            variant="secondary"
            onClick={google}
            disabled={!!busy}
            className="mb-2.5"
            icon={busy === 'google' ? <Loader2 size={16} className="animate-spin" /> : <GoogleIcon />}
          >
            {t('Tiếp tục với Google', 'Continue with Google')}
          </Button>
        )}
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
