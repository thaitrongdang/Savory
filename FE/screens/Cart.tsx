import { Check, ExternalLink, Info, Leaf, QrCode, ShoppingBasket, TriangleAlert, Trophy } from 'lucide-react'
import type { Cart, StoreId } from '@/lib/types'
import { productUrl, storeTotal } from '@/data/mock'
import { Badge, Button, Card, Empty, MoneyText } from '@/components/ui'
import { StoreLogo } from '@/components/StoreLogo'
import { useLang } from '@/state/LanguageContext'
import { trCategory } from '@/lib/i18n/en'
import { cn } from '@/lib/format'
import { AppHeader, SectionTitle, focusCls } from './parts'

interface Props {
  cart: Cart
  excluded: string[]
  onToggleItem: (id: string) => void
  onSelectStore: (id: StoreId) => void
  budget: number
  mealCount: number
  revealPrices?: boolean
  onCheckout: () => void
  onBack?: () => void
  /** A pending VietQR order the user can return to. */
  pendingOrder?: { id: string; total: number } | null
  onResumeOrder?: () => void
  focus?: string
}

export function CartScreen({ cart, excluded, onToggleItem, onSelectStore, budget, mealCount, revealPrices = true, onCheckout, onBack, pendingOrder, onResumeOrder, focus }: Props) {
  const { lang, t } = useLang()
  const totals = cart.stores.map((s) => ({ store: s, total: storeTotal(cart.items, s.id, excluded) }))
  const cheapest = totals.reduce((a, b) => (b.total < a.total ? b : a))
  const selected = totals.find((x) => x.store.id === cart.selectedStore) ?? totals[0]
  const categories = [...new Set(cart.items.map((i) => i.category))]
  const toBuy = cart.items.length - excluded.length
  const atHome = cart.items.filter((i) => excluded.includes(i.id)).reduce((s, i) => s + i.prices[cart.selectedStore], 0)
  const remaining = budget - selected.total
  const over = remaining < 0

  if (cart.items.length === 0) {
    return (
      <Empty
        icon={ShoppingBasket}
        title={t('Giỏ hàng đang trống', 'Your cart is empty')}
        description={t('Tạo thực đơn tuần để Savory tự lên danh sách đi chợ cho bạn.', 'Generate a weekly meal plan to auto-build your grocery list.')}
      />
    )
  }

  return (
    <div className="pb-6">
      <AppHeader
        eyebrow={`${toBuy}/${cart.items.length} ${t('món cần mua · đủ cho', 'items to buy · for')} ${mealCount} ${t('bữa', 'meals')}`}
        title={t('Giỏ đi chợ', 'Grocery Cart')}
        onBack={onBack}
        backLabel={t('Quay lại Thực đơn', 'Back to Plan')}
      />
      <div className="space-y-6 px-5">
        {pendingOrder && onResumeOrder && (
          <button type="button" onClick={onResumeOrder} className="animate-fade-in flex w-full items-center gap-3 rounded-[20px] bg-amber-wash px-4 py-3 text-left">
            <QrCode size={18} strokeWidth={1.8} className="shrink-0 text-amber" />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-ink">
                {t(`Đơn ${pendingOrder.id} đang chờ thanh toán`, `Order ${pendingOrder.id} awaiting payment`)}
              </span>
              <span className="block text-[12px] text-muted">
                <MoneyText value={pendingOrder.total} /> · {t('mã QR vẫn còn hiệu lực', 'QR code still valid')}
              </span>
            </span>
            <span className="shrink-0 text-[13px] font-medium text-amber">{t('Tiếp tục →', 'Resume →')}</span>
          </button>
        )}
        <div>
          <SectionTitle aside={<Badge tone="info">{t('Giá siêu thị cập nhật thật', 'Live supermarket prices')}</Badge>}>
            {cart.stores.length === 2
              ? t('So giá Co.op Online & GO!', 'Compare Co.op Online & GO!')
              : t(`So giá ${cart.stores.length} siêu thị`, `Compare ${cart.stores.length} Supermarkets`)}
          </SectionTitle>
          <div className="grid grid-cols-2 gap-2.5">
            {totals.map(({ store, total }) => {
              const active = store.id === cart.selectedStore
              const isCheapest = store.id === cheapest.store.id
              return (
                <button
                  key={store.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectStore(store.id)}
                  className={cn('relative rounded-[20px] bg-white p-3.5 text-left shadow-card transition-all duration-300', active && 'ring-2 ring-ink', focusCls(focus, `store-${store.id}`))}
                >
                  <div className="flex items-center gap-2.5">
                    <StoreLogo id={store.id} size={34} />
                    <span className="min-w-0 truncate text-[13px] leading-tight font-medium">{store.name}</span>
                  </div>
                  {revealPrices ? (
                    <div className="animate-fade-in mt-3">
                      <MoneyText value={total} animate duration={500} className="text-[18px] font-semibold tracking-[-0.02em]" />
                      <p className={cn('mt-0.5 text-[12px]', isCheapest ? 'font-medium text-herb' : 'text-muted')}>
                        {isCheapest ? t('Rẻ nhất tuần này', 'Cheapest this week') : <MoneyText value={total - cheapest.total} sign />}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-1.5">
                      <div className="h-5 w-24 animate-pulse rounded-full bg-ink/[0.07]" />
                      <div className="h-3 w-16 animate-pulse rounded-full bg-ink/[0.05]" />
                    </div>
                  )}
                  {revealPrices && isCheapest && (
                    <span className="animate-pop absolute -top-2 right-3 inline-flex items-center gap-1 rounded-full bg-herb px-2 py-0.5 text-[11px] font-medium text-white">
                      <Trophy size={11} strokeWidth={2} /> {t('Rẻ nhất', 'Best price')}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex gap-2.5 rounded-[18px] bg-info-wash/70 px-4 py-3 text-[12px] leading-relaxed text-ink/75">
          <Info size={15} strokeWidth={1.8} className="mt-0.5 shrink-0 text-info" />
          <p>
            {t(
              'Bỏ chọn món đã có ở nhà để tính lại tổng tiền. Chạm biểu tượng liên kết để xem giá thật trên trang của siêu thị.',
              'Uncheck items you already have at home to recalculate. Tap the link icon to verify live prices on the supermarket site.',
            )}
          </p>
        </div>

        {categories.map((cat) => (
          <div key={cat}>
            <p className="mb-2 px-1 text-[12px] font-medium tracking-wide text-muted uppercase">{trCategory(cat, lang)}</p>
            <Card padding="none" className="divide-y divide-ink/[0.06]">
              {cart.items
                .filter((i) => i.category === cat)
                .map((it) => {
                  const on = !excluded.includes(it.id)
                  const itemTitle = lang === 'en' ? it.nameEn || it.name : it.name
                  const qtyText = lang === 'en' ? it.quantityLabelEn || it.quantityLabel : it.quantityLabel
                  const liveHref = it.urls?.[selected.store.id] || it.url || productUrl(selected.store, it)
                  return (
                    <div key={it.id} className="flex items-center gap-2 py-2.5 pr-3 pl-4">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        aria-label={itemTitle}
                        onClick={() => onToggleItem(it.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left"
                      >
                        <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all', on ? 'border-herb bg-herb text-white' : 'border-ink/15')}>
                          {on && <Check size={13} strokeWidth={2.8} className="animate-pop" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn('block truncate text-[15px] font-medium transition-colors', !on && 'text-muted line-through decoration-ink/30')}>{itemTitle}</span>
                          <span className="block truncate text-[12px] text-muted">{on ? qtyText : t('Đã có ở nhà', 'Already at home')}</span>
                        </span>
                        <MoneyText value={it.prices[selected.store.id]} className={cn('text-[14px] font-semibold', !on && 'text-muted line-through')} />
                      </button>
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t('Kiểm chứng giá trên siêu thị', 'Verify price on store website')}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-muted transition-colors hover:bg-info-wash hover:text-info focus-visible:bg-info-wash focus-visible:text-info"
                      >
                        <ExternalLink size={13} strokeWidth={1.9} />
                      </a>
                    </div>
                  )
                })}
            </Card>
          </div>
        ))}

        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <StoreLogo id={selected.store.id} size={40} />
            <div className="flex-1">
              <p className="text-[12px] text-muted">
                {t('Tổng giỏ tại', 'Cart total at')} {selected.store.name}
              </p>
              <MoneyText value={selected.total} animate duration={500} className="text-[24px] leading-tight font-semibold tracking-[-0.02em]" />
            </div>
            <span className="tabular text-[12px] text-muted">
              {toBuy} {t('món', 'items')}
            </span>
          </div>
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-ink/[0.06]">
              <div className={cn('h-full rounded-full transition-all duration-700', over ? 'bg-amber' : 'bg-herb')} style={{ width: `${Math.min(100, (selected.total / Math.max(1, budget)) * 100)}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[12px] text-muted">
              <span>
                {t('Ngân sách tuần', 'Weekly budget')} <MoneyText value={budget} className="font-medium text-ink" />
              </span>
              <span>
                {Math.round((selected.total / Math.max(1, budget)) * 100)}% {t('đã dùng', 'used')}
              </span>
            </div>
          </div>
          <div className={cn('flex items-center justify-between rounded-[16px] px-4 py-3', over ? 'bg-amber-wash text-amber' : 'bg-herb-wash text-herb')}>
            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium">
              {over ? <TriangleAlert size={15} strokeWidth={1.8} /> : <Leaf size={15} strokeWidth={1.8} />}
              {over ? t('Vượt ngân sách', 'Over budget') : t('Dư dự kiến', 'Est. surplus')}
            </span>
            <MoneyText value={Math.abs(remaining)} sign={!over} animate duration={500} className="text-[17px] font-semibold" />
          </div>
          {atHome > 0 && (
            <p className="-mt-1 text-center text-[12px] text-muted">
              {t('Tận dụng đồ có sẵn giúp bớt', 'Using pantry items saves')} <MoneyText value={atHome} className="font-medium text-herb" />
            </p>
          )}
          <Button block size="lg" onClick={onCheckout} disabled={toBuy === 0} data-guide="checkout" icon={<QrCode size={17} strokeWidth={1.8} />} className={focusCls(focus, 'checkout')}>
            {t('Thanh toán VietQR', 'Pay with VietQR')}
          </Button>
        </Card>
      </div>
    </div>
  )
}
