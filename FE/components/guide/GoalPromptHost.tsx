'use client'

import { useApp } from '@/state/AppStore'
import { goalKey, writeFlag } from '@/lib/guideFlags'
import { useGuide } from './Guide'
import { SavingsGoalSheet } from './SavingsGoalSheet'

/** Màn đặt mục tiêu ví tiết kiệm sau tutorial; nằm ở tầng layout nên hiện được ở bất kỳ màn nào tutorial kết thúc. */
export function GoalPromptHost() {
  const { goalRequested, requestGoal } = useGuide()
  const { session, wallet, plan, updateSavingsGoal } = useApp()
  if (!goalRequested || !session) return null
  const close = () => {
    writeFlag(goalKey(session.email))
    requestGoal(false)
  }
  return (
    <SavingsGoalSheet
      initialAmount={wallet.goalAmount}
      initialName={wallet.goalName}
      weeklySurplus={Math.max(0, plan?.savings ?? 0)}
      onSave={(name, amount) => {
        updateSavingsGoal(name, amount)
        close()
      }}
      onLater={close}
    />
  )
}
