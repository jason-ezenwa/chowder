import { dietLabel, leaveOutLabel, usualSpendLabel } from '@chowder/contracts';
import type { ProviderMetadata } from 'ai';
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
