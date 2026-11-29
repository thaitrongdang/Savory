import type { OnboardingDraft } from '@/lib/draft'

export interface StepProps {
  draft: OnboardingDraft
  update: (patch: Partial<OnboardingDraft>) => void
  focus?: string
}

export const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
