import { dietLabel, leaveOutLabel, usualSpendLabel } from '@chowder/contracts';
import { TZDate } from '@date-fns/tz';
import { format, startOfWeek } from 'date-fns';
import type { ProviderMetadata, StopCondition, ToolSet } from 'ai';
import type { ChowdeckTurn } from '../../chowdeck/mcp/agent-tools/agent-tools.types';
import { AGENT_TIME_ZONE, CHOWDECK_STATE_LINES } from './agent.constants';
import type { Profile } from '../../profile/profile.schema';

// The second system message: rebuilt every turn, so a taste edited on the
// Preferences page applies on the next turn. Only enum labels reach the model.
export function profileSystemMessage({
  diets,
  leaveOut,
  usualSpend,
}: Pick<Profile, 'diets' | 'leaveOut' | 'usualSpend'>): string {
  const tastes = {
    Diet: diets.length > 0 ? diets.map(dietLabel) : 'No restrictions',
    'Leave out': leaveOut.map(leaveOutLabel),
    'Usual spend on a meal': usualSpendLabel(usualSpend),
  };

  return `<tastes>\n${JSON.stringify(tastes)}\n</tastes>`;
}

// The thinking blocks Anthropic left out of a request because they were bound
// to an earlier prompt, tool list or history, and why.
export function droppedThinking(metadata: ProviderMetadata | undefined): {
  blocks: number;
  reasons: string[];
} {
  const transformations = metadata?.anthropic?.inputTransformations;
  if (!Array.isArray(transformations)) return { blocks: 0, reasons: [] };

  const reasons = transformations.flatMap((entry) =>
    typeof entry === 'object' &&
    entry !== null &&
    !Array.isArray(entry) &&
    entry.type === 'thinking_dropped' &&
    typeof entry.reason === 'string'
      ? [entry.reason]
      : [],
  );

  return { blocks: reasons.length, reasons: [...new Set(reasons)] };
}

// The third system message: today's date where the user is, and the
// Chowdeck connection. Only the default address's id and label reach the model.
export function turnSystemMessage(now: Date, chowdeck: ChowdeckTurn): string {
  return `<today>\n${todayLine(now)}\n</today>\n<chowdeck>\n${chowdeckLines(chowdeck)}\n</chowdeck>`;
}

function chowdeckLines(chowdeck: ChowdeckTurn): string {
  if (chowdeck.status !== 'connected')
    return CHOWDECK_STATE_LINES[chowdeck.status];

  const address = chowdeck.defaultAddress
    ? `The default delivery address: ${JSON.stringify(chowdeck.defaultAddress)}`
    : 'No default delivery address is set yet.';

  return `${CHOWDECK_STATE_LINES.connected}\n${address}`;
}

// "Wednesday, 2026-12-16. This week's Monday is 2026-12-14.", in Lagos time.
export function todayLine(now: Date): string {
  const today = new TZDate(now, AGENT_TIME_ZONE);
  const monday = startOfWeek(today, { weekStartsOn: 1 });

  return `Today is ${format(today, 'EEEE, yyyy-MM-dd')}. This week's Monday is ${format(monday, 'yyyy-MM-dd')}.`;
}

// The turn ends once the recommendation card is up: the card carries the
// details, so nothing follows it. A call that failed doesn't count, so the
// model can still fix its input.
export const recommendationShown: StopCondition<ToolSet> = ({ steps }) =>
  steps
    .at(-1)
    ?.toolResults.some((result) => result.toolName === 'recommend_meals') ??
  false;
