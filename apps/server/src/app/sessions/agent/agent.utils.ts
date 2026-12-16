import { dietLabel, leaveOutLabel, usualSpendLabel } from '@chowder/contracts';
import type { ProviderMetadata } from 'ai';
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
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: AGENT_TIME_ZONE,
      weekday: 'long',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );

  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const date = new Date(`${today}T00:00:00Z`);
  // Days since Monday, with Sunday as the seventh day.
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));

  return `Today is ${parts.weekday}, ${today}. This week's Monday is ${date.toISOString().slice(0, 10)}.`;
}
