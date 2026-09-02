import type { IntentCard, AppConfig, Agent } from '@/lib/types';

export interface AlgorithmCheckResult {
  approved: boolean;
  reason: string;
  warnings: string[];
  checks: { name: string; passed: boolean; detail: string }[];
}

export function runExecutionAlgorithm(
  card: IntentCard,
  config: AppConfig,
  agents: Agent[],
  executedToday: number
): AlgorithmCheckResult {
  const checks: { name: string; passed: boolean; detail: string }[] = [];
  const warnings: string[] = [];

  // 1. Daily spend limit check
  const totalBilled = card.amount + 2.5;
  const withinSpendLimit = totalBilled <= config.daily_spend_limit;
  checks.push({
    name: 'Daily Spend Limit',
    passed: withinSpendLimit,
    detail: withinSpendLimit
      ? `£${totalBilled.toFixed(2)} within £${config.daily_spend_limit} limit`
      : `£${totalBilled.toFixed(2)} exceeds £${config.daily_spend_limit} limit`,
  });

  // 2. Autonomy level check
  const autonomyPasses = config.autonomy_level >= 30;
  checks.push({
    name: 'Autonomy Threshold',
    passed: autonomyPasses,
    detail: autonomyPasses
      ? `Autonomy at ${config.autonomy_level}% (min 30%)`
      : `Autonomy at ${config.autonomy_level}% — below 30% threshold`,
  });

  // 3. Duplicate execution check
  const notDuplicate = executedToday < 50;
  checks.push({
    name: 'Duplicate Guard',
    passed: notDuplicate,
    detail: notDuplicate
      ? `${executedToday} executions today`
      : 'Daily execution cap reached (50)',
  });

  // 4. Relevant agent active check
  const categoryAgentMap: Record<string, string> = {
    sport: 'court_sniper',
    travel: 'travel_radar',
    capital: 'capital_reclamation',
  };
  const requiredAgentKey = categoryAgentMap[card.category];
  const requiredAgent = agents.find((a) => a.agent_key === requiredAgentKey);
  const agentActive = requiredAgent?.is_active ?? true;
  checks.push({
    name: 'Agent Availability',
    passed: agentActive,
    detail: agentActive
      ? `${requiredAgent?.name ?? 'Agent'} is active`
      : `${requiredAgent?.name ?? 'Agent'} is on standby`,
  });
  if (!agentActive) {
    warnings.push(`The relevant agent is on standby. Execution will proceed but no background monitoring will occur.`);
  }

  // 5. Amount sanity check
  const amountValid = card.amount > 0 && card.amount < 1000;
  checks.push({
    name: 'Amount Validation',
    passed: amountValid,
    detail: amountValid
      ? `£${card.amount.toFixed(2)} within valid range`
      : `£${card.amount.toFixed(2)} is outside valid range`,
  });

  // 6. Pro mode bypass for high-value
  if (card.amount > 25 && !config.pro_mode) {
    warnings.push('High-value execution. Pro mode recommended for transactions above £25.');
  }

  const approved = checks.every((c) => c.passed);

  return {
    approved,
    reason: approved
      ? 'All algorithm checks passed. Execution authorized.'
      : 'One or more algorithm checks failed. Execution blocked.',
    warnings,
    checks,
  };
}
