import { cn } from '@/lib/format'

export function Logo({
  dark,
  markOnly,
  className,
}: {
  dark?: boolean
  markOnly?: boolean
  className?: string
}) {
  if (markOnly) {
    return (
      <img
        src="/assets/logo-mark.png"
        alt="Savory"
        className={cn('h-8 w-8 shrink-0 object-contain select-none', className)}
      />
    )
  }

  return (
    <img
      src={dark ? '/assets/logo-dark.png' : '/assets/logo-light.png'}
      alt="Savory"
      className={cn('h-7 w-auto shrink-0 object-contain select-none sm:h-8', className)}
    />
  )
}
