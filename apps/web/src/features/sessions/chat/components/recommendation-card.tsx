import { isChowdeckImage } from '@chowder/contracts'
import { BowlFoodIcon } from '@phosphor-icons/react/dist/csr/BowlFood'
import { useState } from 'react'
import { List, ListRow, ListRowContent, ListRowDescription, ListRowIcon, ListRowTitle, ListRowValue } from '@/components/ui/list'
import { formatKobo } from '@/lib/format-kobo'
import type { MealThumbProps, RecommendationCardProps } from '../chat.types'

// The dish's photo when Chowdeck serves it, else the orange bowl, as also when the photo fails to load.
function MealThumb({ image }: MealThumbProps) {
  const [failed, setFailed] = useState(false)

  return (
    <ListRowIcon variant="thumb" tone="orange">
      {image && isChowdeckImage(image) && !failed ? (
        <img src={image} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <BowlFoodIcon />
      )}
    </ListRowIcon>
  )
}

// The dishes the agent recommends, as Chowdeck lists them. Nothing is ordered from here.
export function RecommendationCard({ meals }: RecommendationCardProps) {
  return (
    <List role="list" aria-label="Recommended dishes" className="md:max-w-110">
      {meals.map((meal, index) => (
        <ListRow key={`${index}-${meal.vendorId}-${meal.itemId}`} role="listitem">
          <MealThumb key={meal.image} image={meal.image} />
          <ListRowContent>
            <ListRowTitle>{meal.title}</ListRowTitle>
            <ListRowDescription>{meal.restaurant}</ListRowDescription>
          </ListRowContent>
          <ListRowValue variant="figure">{formatKobo(meal.price)}</ListRowValue>
        </ListRow>
      ))}
    </List>
  )
}
