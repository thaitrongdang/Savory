import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, CircleCheck, Copy, House, Loader2, PackageCheck, ShieldCheck, TimerReset, Truck, Wallet, Zap } from 'lucide-react'
import type { Order, Store } from '@/lib/types'
import { Button, Card, MoneyText } from '@/components/ui'
import { StoreLogo } from '@/components/StoreLogo'
import { useLang } from '@/state/LanguageContext'
import { cn } from '@/lib/format'
import { QrGraphic } from './QrGraphic'
import { focusCls } from './parts'

export const PAY_WINDOW_SEC = 15 * 60

interface Props {
  order: Order
  store: Store
  /** Seconds left on the QR; computed live when omitted. */
  remainingSec?: number
  /** 0 = đã nhận tiền, 1 = đang soạn, 2 = đang giao, 3 = đã giao. Computed from paidAt when omitted. */
  deliveryStage?: number
  onBack?: () => void
  onSimulatePaid: () => void
  onRenew: () => void
  onWallet: () => void
  onPlan?: () => void
  /** Lỗi từ API (tạo đơn / giả lập thanh toán), hiển thị dưới nút. */
  error?: string
  focus?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [active])
  return now
}

function CopyCode({ code }: { code: string }) {
  const { t } = useLang()
  const [copied, setCopied] = useState(false)
  const tRef = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(tRef.current), [])
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code)
          setCopied(true)
          window.clearTimeout(tRef.current)
          tRef.current = window.setTimeout(() => setCopied(false), 2000)
        } catch {
          setCopied(false)
        }
      }}
      className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors', copied ? 'bg-lime text-ink' : 'bg-ink text-white')}
    >
      {copied ? <Check size={14} strokeWidth={2.4} /> : <Copy size={14} strokeWidth={1.9} />}
      {copied ? t('Đã chép', 'Copied') : t('Sao chép', 'Copy')}
    </button>
  )
}

const STAGES = [
  { icon: CircleCheck, title: 'Đã nhận thanh toán', titleEn: 'Payment received', sub: 'Đơn được xác nhận tự động, không cần gửi biên lai', subEn: 'Order confirmed automatically, no receipt needed' },
  { icon: PackageCheck, title: 'Siêu thị đang soạn hàng', titleEn: 'Supermarket packing order', sub: 'Kiểm tra hạn dùng từng món', subEn: 'Checking freshness of each item' },
  { icon: Truck, title: 'Đang giao hàng...', titleEn: 'Out for delivery...', sub: 'Dự kiến trong 45 phút', subEn: 'Estimated within 45 mins' },
  { icon: House, title: 'Đã giao tận nhà ✓', titleEn: 'Delivered to your door ✓', sub: 'Chúc cả nhà nấu ăn vui vẻ', subEn: 'Enjoy cooking with your family' },
]

export function PaymentScreen({ order, store, remainingSec, deliveryStage, onBack, onSimulatePaid, onRenew, onWallet, onPlan, error, focus }: Props) {
  const { t } = useLang()
  const paid = order.status === 'paid'
  const now = useNow(remainingSec === undefined || (paid && deliveryStage === undefined))
  const expiresAt = order.expiresAt ?? order.createdAt + PAY_WINDOW_SEC * 1000
  const left = remainingSec ?? Math.max(0, Math.floor((expiresAt - now) / 1000))
  const expired = !paid && left <= 0
  const elapsedPaid = order.paidAt ? (now - order.paidAt) / 1000 : 0
  const localStage = elapsedPaid < 2.5 ? 0 : elapsedPaid < 5 ? 1 : elapsedPaid < 9 ? 2 : 3
  // Đơn thật: "đang giao" / "đã giao" lấy theo server; trước đó chỉ chạy tới bước "đang soạn hàng".
  const serverStage = order.deliveryStatus === 'delivered' ? 3 : order.deliveryStatus === 'delivering' ? 2 : Math.min(1, localStage)
  const stage = deliveryStage ?? (order.server ? serverStage : localStage)
  // Ảnh VietQR thật từ SePay khi đã cấu hình tài khoản nhận; chưa có thì giữ QR minh hoạ.
  // Ảnh không tải được (vd. cấu hình tài khoản nhận sai, mạng chặn qr.sepay.vn) → về QR minh hoạ thay vì ảnh vỡ.
  const [failedQr, setFailedQr] = useState<string | null>(null)
  const realQr = order.qrUrl && order.bankAccount && failedQr !== order.qrUrl ? order.qrUrl : null

  const header = (
    <div className="px-5 pt-3 pb-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={t('Quay lại Giỏ hàng', 'Back to Cart')}
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white transition-colors hover:bg-cream-deep"
        >
          <ArrowLeft size={19} strokeWidth={1.8} />
        </button>
      )}
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-muted">
            {t('Đơn', 'Order')} {order.server ? order.transferCode : order.id}
          </p>
          <h1 className="mt-1 text-[30px] leading-[1.12] font-medium tracking-[-0.03em]">
            {paid ? t('Đơn hàng của bạn', 'Your Order') : t('Thanh toán VietQR', 'VietQR Payment')}
          </h1>
        </div>
        <StoreLogo id={store.id} size={38} />
      </div>
    </div>
  )

  if (paid) {
    return (
      <div className="pb-8">
        {header}
        <div className="space-y-5 px-5">
          <div className="flex flex-col items-center text-center">
            <span className="animate-pop flex h-20 w-20 items-center justify-center rounded-full bg-lime-deep text-ink ring-[10px] ring-lime">
              <Check size={38} strokeWidth={2.4} />
            </span>
            <h2 className="mt-6 text-[28px] leading-[1.14] font-medium tracking-[-0.03em]">
              {t('Thanh toán thành công', 'Payment Confirmed')}
            </h2>
            <p className="mt-1 text-[14px] text-muted">
              <MoneyText value={order.total} className="font-medium text-ink" /> · {store.name} · {order.itemCount} {t('món', 'items')}
            </p>
          </div>
          <Card>
            <p className="mb-4 text-[19px] font-medium tracking-[-0.02em]">{t('Trạng thái giao hàng', 'Delivery Status')}</p>
            <ol className="relative space-y-5">
              <span className="absolute top-4 bottom-4 left-[17px] w-0.5 bg-ink/[0.08]" />
              <span className="absolute top-4 left-[17px] w-0.5 bg-lime-deep transition-all duration-700" style={{ height: `calc(${(stage / 3) * 100}% - ${(stage / 3) * 32}px)` }} />
              {STAGES.map((s, i) => {
                const done = i < stage || (i === 3 && stage === 3)
                const active = i === stage && i !== 3
                return (
                  <li key={s.title} className={cn('relative flex items-start gap-3 transition-opacity duration-500', i > stage && 'opacity-40')}>
                    <span
                      className={cn(
                        'relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-500',
                        done ? 'bg-lime-deep text-ink' : active ? 'bg-sand text-ink' : 'bg-cream text-muted',
                      )}
                    >
                      {active && i === 2 ? <Truck size={16} strokeWidth={1.8} className="animate-pulse" /> : <s.icon size={16} strokeWidth={1.8} />}
                    </span>
                    <div className="pt-1">
                      <p className={cn('text-[15px] font-medium', active && 'text-ink', i === 3 && stage === 3 && 'text-ink')}>{t(s.title, s.titleEn)}</p>
                      <p className="text-[12px] text-muted">{t(s.sub, s.subEn)}</p>
                    </div>
                    {active && <Loader2 size={15} strokeWidth={2} className="mt-1.5 ml-auto animate-spin text-muted" />}
                  </li>
                )
              })}
            </ol>
          </Card>
          <Card padding="sm" className="space-y-2 bg-sand px-5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-muted">{t('Mã chuyển khoản', 'Transfer code')}</span>
              <span className="tabular font-medium">{order.transferCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">{t('Xác nhận bởi', 'Verified by')}</span>
              <span className="font-medium">{t('SePay · sandbox mô phỏng MoMo', 'SePay · MoMo sandbox')}</span>
            </div>
          </Card>
          <div className="space-y-2">
            <Button block size="lg" variant="primary" onClick={onWallet} data-guide="open-wallet" icon={<Wallet size={17} strokeWidth={1.8} />} className={focusCls(focus, 'wallet')}>
              {t('Mở Ví & chuyển tiền dư →', 'Open Wallet & move surplus →')}
            </Button>
            <Button block size="lg" variant="secondary" onClick={onPlan}>
              {t('← Quay lại Thực đơn tuần', '← Back to Weekly Plan')}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const urgent = left < 120
  return (
    <div className="pb-8">
      {header}
      <div className="space-y-4 px-5">
        <div className={cn('rounded-[26px] p-4 transition-colors', expired ? 'bg-alert-wash' : urgent ? 'bg-amber-wash' : 'bg-sand')}>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[15px] font-medium">{expired ? t('Mã QR đã hết hạn', 'QR code expired') : t('Thời gian còn lại', 'Time left')}</p>
              <p className="mt-0.5 text-[12px] text-ink/55">{t('Quét mã bằng MoMo hoặc app ngân hàng bất kỳ', 'Scan with MoMo or any banking app')}</p>
            </div>
            <span className={cn('tabular text-[30px] leading-none font-medium tracking-[-0.02em]', expired ? 'text-alert' : urgent ? 'text-amber' : 'text-ink')}>
              {pad(Math.floor(left / 60))}:{pad(left % 60)}
            </span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/70">
            <div className={cn('h-full rounded-full transition-[width] duration-1000 ease-linear', urgent ? 'bg-amber' : 'bg-sand-deep')} style={{ width: `${(left / PAY_WINDOW_SEC) * 100}%` }} />
          </div>
        </div>

        <Card radius="xl" className={cn('p-5 transition-opacity', expired && 'opacity-40')}>
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold tracking-[0.02em]">
              <span className="text-alert">Viet</span>
              <span className="text-info">QR</span>
            </span>
            <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium text-muted">NAPAS 247</span>
          </div>
          <div className="mx-auto mt-4 w-fit rounded-[24px] bg-white p-3 ring-1 ring-ink/[0.08]">
            {realQr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={realQr}
                alt={t('Mã VietQR thanh toán', 'VietQR payment code')}
                width={208}
                height={208}
                onError={() => setFailedQr(realQr)}
                className="h-[208px] w-[208px] object-contain"
              />
            ) : (
              <QrGraphic seed={order.transferCode.charCodeAt(2) * 97 + order.total / 1000} size={208} />
            )}
          </div>
          <div className="mt-4 text-center">
            <p className="text-[12px] text-muted">{t('Số tiền', 'Amount')}</p>
            <MoneyText value={order.total} className="text-[34px] leading-tight font-medium tracking-[-0.03em] text-ink" />
            <p className="mt-1 text-[13px] text-muted">
              {t('Đơn tại', 'Order at')} <span className="font-medium text-ink">{store.name}</span> · {t('Người nhận: tài khoản thử nghiệm Savory', 'Payee: Savory test account')}
              {order.bankCode ? <span> · {order.bankCode}</span> : null}
              {order.bankAccount ? <span className="tabular"> · {order.bankAccount}</span> : null}
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-lime p-3 pl-4">
            <div className="flex-1">
              <p className="text-[11px] text-ink/55">{t('Nội dung chuyển khoản', 'Transfer memo')}</p>
              <p className="tabular text-[22px] font-medium tracking-[0.06em]">{order.transferCode}</p>
            </div>
            <CopyCode code={order.transferCode} />
          </div>
        </Card>

        {expired ? (
          <Button block size="lg" variant="dark" onClick={onRenew} icon={<TimerReset size={17} strokeWidth={1.8} />}>
            {t('Tạo mã QR mới', 'Generate new QR')}
          </Button>
        ) : (
          <>
            <div className="flex items-center gap-3 rounded-[20px] bg-mint px-4 py-3 text-ink">
              <Loader2 size={17} strokeWidth={2} className="shrink-0 animate-spin" />
              <p className="text-[13px] font-medium">{t('Đang chờ xác nhận thanh toán (sandbox SePay)...', 'Waiting for payment confirmation (SePay sandbox)...')}</p>
            </div>
            <button
              type="button"
              onClick={onSimulatePaid}
              data-guide="simulate"
              className={cn(
                'flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-medium text-white transition-transform active:scale-[0.98]',
                focusCls(focus, 'simulate'),
              )}
            >
              <Zap size={16} strokeWidth={1.8} className="text-white" /> {t('Giả lập thanh toán thành công', 'Simulate Payment Success')}
            </button>
          </>
        )}
        {error ? <p className="rounded-[14px] bg-alert-wash px-4 py-3 text-[13px] text-alert">{error}</p> : null}
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <ShieldCheck size={13} strokeWidth={1.8} className="mt-px shrink-0" />
          <span>
            {t(
              'Bản thử nghiệm: MoMo chưa có sandbox thanh toán nên Savory dùng SePay để mô phỏng. Bản chính thức: bạn duyệt thanh toán trong MoMo, tiền trích từ ví MoMo của bạn; Savory không giữ tiền và không tự rút tiền của bạn.',
              'Pilot: MoMo has no payment sandbox, so Savory simulates it with SePay. In production you approve the payment in MoMo and it is debited from your MoMo wallet; Savory never holds or withdraws your money on its own.',
            )}
          </span>
        </p>
      </div>
    </div>
  )
}
