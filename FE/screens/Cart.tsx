import {
  Apple,
  Beef,
  Carrot,
  Check,
  Drumstick,
  Egg,
  ExternalLink,
  Fish,
  Leaf,
  Milk,
  Package,
  QrCode,
  Salad,
  ShoppingBasket,
  Sparkles,
  Store,
  TriangleAlert,
  Trophy,
  Utensils,
  Wheat,
  type LucideIcon,
} from 'lucide-react'
import { InfoDot } from '@/components/guide/Guide'
import type { Cart, StoreId } from '@/lib/types'
import { productUrl, storeTotal } from '@/data/mock'
import { Button, Card, Empty, MoneyText } from '@/components/ui'
import { StoreLogo } from '@/components/StoreLogo'
import { useLang } from '@/state/LanguageContext'
import { trCartItemName, trCartQty, trCategory, trStoreName } from '@/lib/i18n/en'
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

function categoryMeta(cat: string): { icon: LucideIcon; cls: string } {
  const c = cat.toLowerCase()
  if (c.includes('thịt') || c.includes('cá') || c.includes('chính')) return { icon: Beef, cls: 'bg-terra-wash text-terra' }
  if (c.includes('trứng') || c.includes('đậu')) return { icon: Egg, cls: 'bg-amber-wash text-amber' }
  if (c.includes('rau') || c.includes('củ')) return { icon: Salad, cls: 'bg-lime text-ink' }
  if (c.includes('trái') || c.includes('sữa')) return { icon: Milk, cls: 'bg-info-wash text-info' }
  if (c.includes('khô') || c.includes('gia vị')) return { icon: Wheat, cls: 'bg-amber-wash text-amber' }
  return { icon: Package, cls: 'bg-cream-deep text-ink/70' }
}

function itemIconMeta(name: string): { icon: LucideIcon; cls: string } {
  const n = name.toLowerCase()
  if (n.includes('gà')) return { icon: Drumstick, cls: 'bg-terra-wash text-terra' }
  if (n.includes('cá') || n.includes('tôm') || n.includes('mực')) return { icon: Fish, cls: 'bg-info-wash text-info' }
  if (n.includes('thịt') || n.includes('bò') || n.includes('heo') || n.includes('ba chỉ')) return { icon: Beef, cls: 'bg-terra-wash text-terra' }
  if (n.includes('trứng')) return { icon: Egg, cls: 'bg-amber-wash text-amber' }
  if (n.includes('đậu')) return { icon: Utensils, cls: 'bg-amber-wash text-amber' }
  if (n.includes('cà chua') || n.includes('cà rốt') || n.includes('khoai')) return { icon: Carrot, cls: 'bg-terra-wash text-terra' }
  if (n.includes('rau') || n.includes('cải') || n.includes('hành') || n.includes('sả')) return { icon: Leaf, cls: 'bg-lime text-ink' }
  if (n.includes('sữa')) return { icon: Milk, cls: 'bg-info-wash text-info' }
  if (n.includes('táo') || n.includes('chuối') || n.includes('cam') || n.includes('trái')) return { icon: Apple, cls: 'bg-lime text-ink' }
  if (n.includes('gạo') || n.includes('bún') || n.includes('mì') || n.includes('yến mạch')) return { icon: Wheat, cls: 'bg-amber-wash text-amber' }
  return { icon: ShoppingBasket, cls: 'bg-cream text-ink/65' }
}

export function CartScreen({
  cart,
  excluded,
  onToggleItem,
  onSelectStore,
  budget,
  mealCount,
  revealPrices = true,
  onCheckout,
  onBack,
  pendingOrder,
  onResumeOrder,
  focus,
}: Props) {
  const { lang, t } = useLang()
  const totals = cart.stores.map((s) => ({ store: s, total: storeTotal(cart.items, s.id, excluded) }))
  const cheapest = totals.reduce((a, b) => (b.total < a.total ? b : a))
  const highest = totals.reduce((a, b) => (b.total > a.total ? b : a))
  const selected = totals.find((x) => x.store.id === cart.selectedStore) ?? totals[0]
  const categories = [...new Set(cart.items.map((i) => i.category))]
  const toBuy = cart.items.length - excluded.length
  const atHome = cart.items.filter((i) => excluded.includes(i.id)).reduce((s, i) => s + i.prices[cart.selectedStore], 0)
  const remaining = budget - selected.total
  const over = remaining < 0
  const usedPct = Math.round((selected.total / Math.max(1, budget)) * 100)
  const isSelectedCheapest = selected.store.id === cheapest.store.id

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
    <div className="pb-8">
      <AppHeader
        eyebrow={`${toBuy}/${cart.items.length} ${t('món cần mua · đủ cho', 'items · covers')} ${mealCount} ${t('bữa', 'meals')}`}
        title={t('Giỏ đi chợ', 'Grocery Cart')}
        onBack={onBack}
        backLabel={t('Quay lại Thực đơn', 'Back to Plan')}
      />

      <div className="space-y-5 px-5">
        {/* Pending VietQR order banner */}
        {pendingOrder && onResumeOrder && (
          <button
            type="button"
            onClick={onResumeOrder}
            className="animate-fade-in flex w-full items-center gap-3 rounded-[20px] bg-amber-wash px-4 py-3 text-left ring-1 ring-amber/20 transition-transform active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-amber/15 text-amber">
              <QrCode size={17} strokeWidth={1.9} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-semibold text-ink">
                {t(`Đơn ${pendingOrder.id} đang chờ thanh toán`, `Order ${pendingOrder.id} awaiting payment`)}
              </span>
              <span className="block text-[12px] text-muted">
                <MoneyText value={pendingOrder.total} /> · {t('mã QR vẫn còn hiệu lực', 'QR code still valid')}
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-semibold text-amber">
              {t('Tiếp tục →', 'Resume →')}
            </span>
          </button>
        )}

        {/* 1. Hero Live Cart Summary Card (Dark Editorial Fintech Style) */}
        <div className="relative overflow-hidden rounded-[28px] bg-brand p-5 text-white shadow-[0_18px_40px_-18px_rgba(201,61,31,0.6)]">
          <div className="pointer-events-none absolute -top-20 -right-12 h-48 w-48 rounded-full bg-herb/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-12 h-40 w-40 rounded-full bg-terra/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="rounded-full bg-white p-0.5 shadow-sm">
                  <StoreLogo id={selected.store.id} size={28} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-white">{trStoreName(selected.store.name, lang)}</p>
                  <p className="text-[11px] text-white/55">
                    {toBuy} {t('món cần mua', 'items to buy')}
                  </p>
                </div>
              </div>
              {revealPrices && isSelectedCheapest && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-[11px] font-semibold text-ink">
                  <Trophy size={11} strokeWidth={2.2} /> {t('Giá tốt nhất', 'Best price')}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium tracking-[0.06em] text-white/50 uppercase">
                  {t('Tổng giỏ dự kiến', 'Estimated Cart Total')}
                </p>
                {revealPrices ? (
                  <MoneyText value={selected.total} animate duration={500} className="mt-1 block text-[32px] leading-none font-semibold tracking-[-0.03em]" />
                ) : (
                  <div className="mt-2 h-8 w-36 animate-pulse rounded-lg bg-white/10" />
                )}
              </div>
              {revealPrices && (
                <div
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold',
                    over ? 'bg-amber/20 text-[#fbbf24] ring-1 ring-[#fbbf24]/30' : 'bg-lime text-ink',
                  )}
                >
                  {over ? <TriangleAlert size={12} strokeWidth={2} /> : <Leaf size={12} strokeWidth={2} />}
                  <MoneyText value={Math.abs(remaining)} sign={!over} />
                </div>
              )}
            </div>

            {/* Budget utilization bar */}
            <div className="mt-4 rounded-[14px] bg-white/[0.06] px-3.5 py-2.5 ring-1 ring-white/[0.06]">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="text-white/65">
                  {t('Ngân sách tuần', 'Weekly budget')}{' '}
                  <MoneyText value={budget} className="font-semibold text-white" />
                </span>
                <span className={cn('tabular font-semibold', over ? 'text-[#fbbf24]' : 'text-white')}>
                  {usedPct}% {t('đã dùng', 'used')}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', over ? 'bg-[#fbbf24]' : 'bg-white')}
                  style={{ width: `${Math.min(100, usedPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Supermarket Price Comparison */}
        <div>
          <SectionTitle
            aside={
              <span className="inline-flex items-center gap-1 rounded-full bg-info-wash px-2.5 py-0.5 text-[11px] font-semibold text-info">
                <Sparkles size={11} strokeWidth={2} /> {t('Giá thật', 'Live prices')}
              </span>
            }
          >
            <span className="inline-flex items-center gap-1.5">
              {cart.stores.length === 2
                ? t('So giá Co.op Online & GO!', 'Compare Co.op Online & GO!')
                : t(`So giá ${cart.stores.length} siêu thị`, `Compare ${cart.stores.length} Supermarkets`)}
              <InfoDot topic="cart-compare" />
            </span>
          </SectionTitle>
          <div data-guide="cart-compare" className="grid grid-cols-2 gap-2.5">
            {totals.map(({ store, total }) => {
              const active = store.id === cart.selectedStore
              const isCheapest = store.id === cheapest.store.id
              const barPct = highest.total > 0 ? Math.max(35, Math.round((total / highest.total) * 100)) : 100
              return (
                <button
                  key={store.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectStore(store.id)}
                  className={cn(
                    'relative flex flex-col justify-between rounded-[20px] bg-white p-3.5 text-left transition-all duration-200',
                    active ? 'ring-2 ring-ink shadow-[0_10px_24px_-12px_rgba(25,26,24,0.28)]' : 'shadow-card ring-1 ring-ink/[0.04] hover:ring-ink/15',
                    focusCls(focus, `store-${store.id}`),
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <StoreLogo id={store.id} size={30} />
                      <span className="min-w-0 truncate text-[13px] leading-tight font-semibold text-ink">{trStoreName(store.name, lang)}</span>
                    </div>
                    <span
                      className={cn(
                        'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-all',
                        active ? 'border-ink bg-ink text-white' : 'border-ink/15',
                      )}
                    >
                      {active && <Check size={10} strokeWidth={3} />}
                    </span>
                  </div>

                  {revealPrices ? (
                    <div className="animate-fade-in mt-3">
                      <div className="flex items-baseline justify-between gap-1">
                        <MoneyText value={total} animate duration={500} className="text-[17px] font-semibold tracking-[-0.02em] text-ink" />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        {isCheapest ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-herb-wash px-2 py-0.5 text-[10.5px] font-semibold text-herb">
                            <Trophy size={10} strokeWidth={2.2} /> {t('Rẻ nhất', 'Cheapest')}
                          </span>
                        ) : (
                          <span className="tabular text-[11.5px] font-medium text-muted">
                            <MoneyText value={total - cheapest.total} sign />
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-ink/[0.06]">
                        <div
                          className={cn('h-full rounded-full transition-all duration-500', isCheapest ? 'bg-herb' : active ? 'bg-ink/70' : 'bg-ink/20')}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-1.5">
                      <div className="h-5 w-24 animate-pulse rounded-full bg-ink/[0.07]" />
                      <div className="h-3 w-16 animate-pulse rounded-full bg-ink/[0.05]" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 px-1 text-[11.5px] text-muted">
            <Store size={12.5} strokeWidth={1.8} className="shrink-0 text-ink/50" />
            <span>
              {t(
                'Chạm để bỏ món đã có ở nhà · Bấm biểu tượng mở để xem giá gốc tại siêu thị.',
                'Tap items to mark already at home · Tap the link icon to verify live shelf price.',
              )}
            </span>
          </p>
        </div>

        {/* 3. Categorized Grocery Checklist with Category & Item Icons */}
        <div className="space-y-4">
          {categories.map((cat) => {
            const catItems = cart.items.filter((i) => i.category === cat)
            const catActiveCount = catItems.filter((i) => !excluded.includes(i.id)).length
            const catSubtotal = catItems.reduce((sum, i) => (excluded.includes(i.id) ? sum : sum + i.prices[selected.store.id]), 0)
            const { icon: CatIcon, cls: catCls } = categoryMeta(cat)
            return (
              <div key={cat}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn('flex h-6 w-6 items-center justify-center rounded-[8px]', catCls)}>
                      <CatIcon size={13} strokeWidth={2.1} />
                    </span>
                    <span className="text-[11.5px] font-semibold tracking-[0.07em] text-ink/75 uppercase">{trCategory(cat, lang)}</span>
                    <span className="tabular rounded-full bg-ink/[0.06] px-2 py-0.5 text-[10.5px] font-semibold text-ink/70">
                      {catActiveCount}/{catItems.length}
                    </span>
                  </div>
                  <MoneyText value={catSubtotal} className="text-[12px] font-semibold text-muted" />
                </div>
                <Card padding="none" className="divide-y divide-ink/[0.05] overflow-hidden">
                  {catItems.map((it) => {
                    const on = !excluded.includes(it.id)
                    const itemTitle = trCartItemName(it.name, it.nameEn, lang)
                    const qtyText = trCartQty(it.quantityLabel, it.quantityLabelEn, lang)
                    const liveHref = it.urls?.[selected.store.id] || it.url || productUrl(selected.store, it)
                    const { icon: ItemIcon, cls: itemCls } = itemIconMeta(it.name)
                    return (
                      <div key={it.id} className={cn('flex items-center gap-2 py-2.5 pr-3 pl-3.5 transition-colors', !on && 'bg-cream/55')}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          aria-label={itemTitle}
                          onClick={() => onToggleItem(it.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 py-0.5 text-left"
                        >
                          <span
                            className={cn(
                              'flex h-5 w-5 shrink-0 items-center justify-center rounded-[7px] border-2 transition-all',
                              on ? 'border-herb bg-herb text-white shadow-[0_2px_6px_-2px_rgba(21,128,61,0.55)]' : 'border-ink/20 bg-white',
                            )}
                          >
                            {on && <Check size={11} strokeWidth={3} className="animate-pop" />}
                          </span>
                          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] transition-opacity', itemCls, !on && 'opacity-45')}>
                            <ItemIcon size={15} strokeWidth={1.9} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn('block truncate text-[14px] font-medium transition-colors', !on ? 'text-muted line-through decoration-ink/30' : 'text-ink')}>
                              {itemTitle}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1.5">
                              {on ? (
                                <span className="inline-block rounded-md bg-cream px-1.5 py-0.5 text-[11px] font-medium text-muted">{qtyText}</span>
                              ) : (
                                <span className="inline-block rounded-md bg-herb-wash px-1.5 py-0.5 text-[10.5px] font-semibold text-herb">
                                  {t('Đã có ở nhà', 'At home')}
                                </span>
                              )}
                            </span>
                          </span>
                          <MoneyText value={it.prices[selected.store.id]} className={cn('text-[13.5px] font-semibold', !on ? 'text-muted/60 line-through' : 'text-ink')} />
                        </button>
                        <a
                          href={liveHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t('Kiểm chứng giá trên siêu thị', 'Verify price on store website')}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-muted transition-colors hover:bg-info-wash hover:text-info focus-visible:bg-info-wash focus-visible:text-info"
                        >
                          <ExternalLink size={12.5} strokeWidth={1.9} />
                        </a>
                      </div>
                    )
                  })}
                </Card>
              </div>
            )
          })}
        </div>

        {/* 4. Receipt-style Checkout Summary Card */}
        <Card className="space-y-4">
          <div className="space-y-2 text-[13.5px]">
            <div className="flex items-center justify-between text-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShoppingBasket size={14} strokeWidth={1.8} />
                {t('Tạm tính', 'Subtotal')} ({toBuy} {t('món', 'items')})
              </span>
              <MoneyText value={selected.total} className="font-medium text-ink" />
            </div>
            {atHome > 0 && (
              <div className="flex items-center justify-between text-herb">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles size={14} strokeWidth={1.8} />
                  {t('Tiết kiệm từ đồ có sẵn', 'Saved from pantry')}
                </span>
                <MoneyText value={-atHome} sign className="font-semibold" />
              </div>
            )}
            <div className="flex items-center justify-between border-t border-dashed border-ink/12 pt-2.5">
              <span className="font-semibold text-ink">
                {t('Tổng thanh toán', 'Total due')} · {selected.store.short}
              </span>
              <MoneyText value={selected.total} animate duration={500} className="text-[20px] font-semibold tracking-[-0.02em] text-ink" />
            </div>
          </div>

          <div className={cn('flex items-center justify-between rounded-[14px] px-3.5 py-2.5 text-[13px]', over ? 'bg-amber-wash text-amber' : 'bg-lime text-ink')}>
            <span className="inline-flex items-center gap-1.5 font-medium">
              {over ? <TriangleAlert size={14} strokeWidth={1.9} /> : <Leaf size={14} strokeWidth={1.9} />}
              {over ? t('Vượt ngân sách tuần', 'Over weekly budget') : t('Còn dư vào sổ tiết kiệm', 'Surplus to savings')}
            </span>
            <MoneyText value={Math.abs(remaining)} sign={!over} animate duration={500} className="text-[15px] font-semibold" />
          </div>

          <Button
            block
            size="lg"
            onClick={onCheckout}
            disabled={toBuy === 0}
            data-guide="checkout"
            icon={<QrCode size={17} strokeWidth={1.8} />}
            className={focusCls(focus, 'checkout')}
          >
            {t('Thanh toán VietQR', 'Pay with VietQR')}
          </Button>
        </Card>
      </div>
    </div>
  )
}
