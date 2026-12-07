import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Empties every table in the test database (keeps the migration history). */
export async function cleanDatabase(): Promise<void> {
  const tables: { tablename: string }[] = await prisma.$queryRaw`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  `;
  const names = tables
    .map(({ tablename }) => tablename)
    .filter((name) => name !== "_prisma_migrations")
    .map((name) => `"${name}"`);
  if (names.length > 0) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${names.join(", ")} RESTART IDENTITY CASCADE;`);
  }
}
