import { HEADLINE, HEADLINE_LEAD, LUNCHES } from '../landing.constants'

// The last dish leads the reel too, so the loop closes without a jump.
const WORDS = [LUNCHES[LUNCHES.length - 1], ...LUNCHES].map(({ word }) => word)

// "Today's lunch:" over a one-line window that rolls to each dish as it's chosen in the phone below.
// Without motion the window rests on the first chat's dish.
export function RollingHeadline() {
  return (
    <h1 className="text-hero-lead">
      <span className="sr-only">{HEADLINE}</span>
      <span aria-hidden="true" className="block">
        {HEADLINE_LEAD}
      </span>
      <span aria-hidden="true" className="block h-[1lh] overflow-hidden whitespace-nowrap">
        <span className="block -translate-y-[1lh] motion-safe:animate-lunch-word">
          {WORDS.map((word, index) => (
            <span key={index} className="block h-[1lh]">
              {word}
            </span>
          ))}
        </span>
      </span>
    </h1>
  )
}
