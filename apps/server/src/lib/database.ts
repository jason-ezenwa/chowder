import { DATABASE_NAME } from '@chowder/contracts';

export { DATABASE_NAME };

export function getMongoUri(): string {
  return (
    process.env.MONGODB_URI || `mongodb://localhost:27017/${DATABASE_NAME}`
  );
}
