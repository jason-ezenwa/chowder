import { HEADLINE, HEADLINE_LEAD, HEADLINE_WORDS } from '../landing.constants'

// "Today's lunch:" over a one-line window the dishes roll through, ending on "sorted.".
// Screen readers hear the finished line; without motion the window rests on the last word.
export function RollingHeadline() {
  return (
    <h1 className="text-hero">
      <span className="sr-only">{HEADLINE}</span>
      {/* The T's crossbar weighs the centred line left; the padding moves it back to the eye's centre. */}
      <span aria-hidden="true" className="block max-lg:pl-2">
        {HEADLINE_LEAD}
      </span>
      <span aria-hidden="true" className="block h-[1lh] overflow-hidden">
        <span className="block -translate-y-4/5 motion-safe:animate-headline-roll">
          {HEADLINE_WORDS.map((word) => (
            <span key={word} className="block h-[1lh]">
              {word}
            </span>
          ))}
        </span>
      </span>
    </h1>
  )
}
