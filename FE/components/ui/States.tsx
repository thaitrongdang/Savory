import type { ReactNode } from 'react'
import { AlertTriangle, Loader2, RotateCw, type LucideIcon } from 'lucide-react'
import { IconBadge } from './Badge'
import { Button } from './Button'
import { cn } from '@/lib/format'

export function Loading({ label = 'Đang tải…', className }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12 text-muted', className)} role="status">
      <Loader2 className="animate-spin text-terra" size={26} strokeWidth={1.8} />
      <span className="text-[14px]">{label}</span>
    </div>
  )
}

export function Empty({ icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <IconBadge icon={icon} tone="neutral" size={56} />
      <p className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{title}</p>
      {description && <p className="mt-1.5 max-w-[260px] text-[14px] leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBox({ title = 'Đã có lỗi xảy ra', message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-[20px] bg-alert-wash p-4 text-alert" role="alert">
      <AlertTriangle size={20} strokeWidth={1.8} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="mt-0.5 text-[14px] leading-relaxed text-alert/80">{message}</p>
        {onRetry && (
          <Button size="sm" variant="secondary" className="mt-3 !text-alert" icon={<RotateCw size={14} />} onClick={onRetry}>
            Thử lại
          </Button>
        )}
      </div>
    </div>
  )
}
