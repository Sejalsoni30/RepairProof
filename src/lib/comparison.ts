import { HARDWARE_TEST_IDS } from '../constants/hardwareTests'
import type {
  CheckStatus,
  ComparisonRow,
  ComparisonStatus,
  ComparisonSummary,
  HardwareChecklistMap,
} from '../types/repair'

/**
 * Neutral comparison between before-repair and after-repair user-reported checks.
 * Never infers fault, damage cause, or wrongdoing.
 */
export function compareCheckStatuses(
  before: CheckStatus,
  after: CheckStatus,
): ComparisonStatus {
  if (
    before === null ||
    after === null ||
    before === 'unable' ||
    before === 'skipped' ||
    after === 'unable' ||
    after === 'skipped'
  ) {
    return 'unable_to_test'
  }

  if (before === 'working' && after === 'problem') {
    return 'new_issue_detected'
  }

  if (before === 'problem' && after === 'working') {
    return 'issue_resolved'
  }

  return 'no_change'
}

export function buildComparisonSummary(
  beforeMap: HardwareChecklistMap,
  afterMap: HardwareChecklistMap,
): ComparisonSummary {
  const rows: ComparisonRow[] = HARDWARE_TEST_IDS.map((testId) => {
    const before = beforeMap[testId]
    const after = afterMap[testId]
    return {
      testId,
      before,
      after,
      result: compareCheckStatuses(before.status, after.status),
    }
  })

  return {
    total: rows.length,
    noChange: rows.filter((r) => r.result === 'no_change').length,
    issueResolved: rows.filter((r) => r.result === 'issue_resolved').length,
    newIssueDetected: rows.filter((r) => r.result === 'new_issue_detected').length,
    unableToTest: rows.filter((r) => r.result === 'unable_to_test').length,
    rows,
  }
}

export function countChecklistProgress(map: HardwareChecklistMap): {
  completed: number
  working: number
  problem: number
  unable: number
  skipped: number
  total: number
} {
  let working = 0
  let problem = 0
  let unable = 0
  let skipped = 0

  for (const id of HARDWARE_TEST_IDS) {
    const status = map[id].status
    if (status === 'working') working += 1
    else if (status === 'problem') problem += 1
    else if (status === 'unable') unable += 1
    else if (status === 'skipped') skipped += 1
  }

  const completed = working + problem + unable + skipped
  return { completed, working, problem, unable, skipped, total: HARDWARE_TEST_IDS.length }
}
