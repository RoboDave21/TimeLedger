/**
 * Applies a change to the time rules only when the result is valid. An
 * invalid change is not saved; its problem is kept so the section can show
 * it next to the fields until the next valid change.
 */
import { useState } from 'react'
import type { TimeRules } from '@shared/types'
import { updateTimeRules, useSettings } from '@renderer/data'
import { checkTimeRules, type TimeRulesProblem } from '../../logic/timeRulesCheck'

export interface TimeRulesEditor {
  rules: TimeRules
  problem: TimeRulesProblem | null
  apply: (patch: Partial<TimeRules>) => void
}

export function useTimeRulesEditor(): TimeRulesEditor {
  const rules = useSettings().timeRules
  const [problem, setProblem] = useState<TimeRulesProblem | null>(null)
  const apply = (patch: Partial<TimeRules>): void => {
    const problems = checkTimeRules({ ...rules, ...patch })
    if (problems.length > 0) {
      setProblem(problems[0])
      return
    }
    setProblem(null)
    updateTimeRules(patch)
  }
  return { rules, problem, apply }
}
