import type { ModelMessage } from 'ai';
import { isRecord, records, toNumber, toText } from '../../raw-values';
import type { Raw } from '../../raw-values';

// The dishes in one trimmed Chowdeck result: a menu's, or a product search's
// under each restaurant.
function dishesIn(output: unknown): Raw[] {
  if (!isRecord(output) || !isRecord(output.data)) return [];

  return [
    ...records(output.data.dishes),
    ...records(output.data.restaurants).flatMap(({ dishes }) =>
      records(dishes),
    ),
  ];
}

// Photo by dish id, from the Chowdeck results the model was sent, so not
// from before the latest compaction. The latest photo of a dish wins.
export function dishPhotos(messages: ModelMessage[]): Map<number, string> {
  const photos = new Map<number, string>();

  for (const message of messages) {
    if (message.role !== 'tool') continue;

    for (const part of message.content) {
      if (part.type !== 'tool-result' || part.output.type !== 'json') continue;

      for (const dish of dishesIn(part.output.value)) {
        const id = toNumber(dish.id);
        const image = toText(dish.image);
        if (id !== null && image) photos.set(id, image);
      }
    }
  }

  return photos;
}

export function withPhoto<T extends { itemId: number }>(
  meal: T,
  photos: Map<number, string>,
): T & { image?: string } {
  const image = photos.get(meal.itemId);
  return image ? { ...meal, image } : meal;
}
