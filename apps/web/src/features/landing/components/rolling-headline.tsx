import { HEADLINE, HEADLINE_END, HEADLINE_LEAD, LUNCHES } from '../landing.constants'

// Blank until the first dish is chosen.
const WORDS = ['', ...LUNCHES.map(({ word }) => word), HEADLINE_END]

// "Today's lunch:" over a one-line window that rolls to each dish as it's chosen in the phone below,
// then stops on the last word. Without motion it starts there.
export function RollingHeadline() {
  return (
    <h1 className="text-hero-lead">
      <span className="sr-only">{HEADLINE}</span>
      <span aria-hidden="true" className="block">
        {HEADLINE_LEAD}
      </span>
      <span aria-hidden="true" className="block h-[1lh] overflow-hidden whitespace-nowrap">
        <span className="block -translate-y-[6lh] motion-safe:animate-lunch-word">
          {WORDS.map((word) => (
            <span key={word} className="block h-[1lh]">
              {word}
            </span>
          ))}
        </span>
      </span>
    </h1>
  )
}
