import { PrismaClient } from "@prisma/client";

import { seedSampleData } from "../prisma/sample-data";

export {
  SAMPLE_COMMENT_IDS,
  SAMPLE_PASSWORD,
  SAMPLE_RECIPE_IDS,
  SAMPLE_USERS,
} from "../prisma/sample-data";

const prisma = new PrismaClient();

export async function seedDatabase(): Promise<void> {
  await seedSampleData(prisma);
}
