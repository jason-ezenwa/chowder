import { describe, expect, it } from 'vitest';
import { profileSystemMessage } from './agent.utils';

describe('profileSystemMessage', () => {
  it('names the tastes by their labels', () => {
    expect(
      profileSystemMessage({
        diets: ['halal'],
        leaveOut: ['pork', 'very-spicy'],
        usualSpend: '5k',
      }),
    ).toBe(
      [
        '<tastes>',
        JSON.stringify({
          Diet: ['Halal'],
          'Leave out': ['Pork', 'Very spicy'],
          'Usual spend on a meal': '₦5k',
        }),
        '</tastes>',
      ].join('\n'),
    );
  });

  it('says no restrictions when no diet is picked', () => {
    expect(
      profileSystemMessage({ diets: [], leaveOut: [], usualSpend: 'any' }),
    ).toContain('"Diet":"No restrictions"');
  });
});
