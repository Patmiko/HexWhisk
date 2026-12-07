import { PrismaClient } from "@prisma/client";

import { seedSampleData } from "./sample-data";

const prisma = new PrismaClient();

seedSampleData(prisma)
  .then(() => {
    console.log("Seeded HexWhisk sample data (all passwords: \"password\").");
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
