import { describe, expect, it } from 'vitest';
import { profileSystemMessage, todayLine } from './agent.utils';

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

describe('todayLine', () => {
  it("gives today's date and this week's Monday in Lagos", () => {
    expect(todayLine(new Date('2026-12-16T12:00:00Z'))).toBe(
      "Today is Wednesday, 2026-12-16. This week's Monday is 2026-12-14.",
    );
  });

  it('counts Sunday as the end of the week, in Lagos time', () => {
    // 23:30 UTC on Sunday is already Monday 00:30 in Lagos.
    expect(todayLine(new Date('2026-12-20T23:30:00Z'))).toBe(
      "Today is Monday, 2026-12-21. This week's Monday is 2026-12-21.",
    );

    expect(todayLine(new Date('2026-12-20T12:00:00Z'))).toBe(
      "Today is Sunday, 2026-12-20. This week's Monday is 2026-12-14.",
    );
  });
});
