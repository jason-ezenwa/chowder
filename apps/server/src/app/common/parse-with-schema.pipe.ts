import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

// Validates a body with the same zod schema the web app's form uses, so the
// two can't drift. Each message names the field it is about.
export class ParseWithSchemaPipe<Schema extends z.ZodType>
  implements PipeTransform<unknown, z.output<Schema>>
{
  constructor(private readonly schema: Schema) {}

  transform(value: unknown): z.output<Schema> {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      throw new BadRequestException(
        result.error.issues.map((issue) =>
          issue.path.length > 0
            ? `${issue.path.join('.')}: ${issue.message}`
            : issue.message,
        ),
      );
    }

    return result.data;
  }
}
