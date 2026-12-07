/**
 * Sample HexWhisk data, mirroring `SampleData.swift` in the iOS app.
 * Used by `npm run seed` and by the e2e tests. Safe to run more than once.
 * Every account's password is "password".
 */
import * as bcrypt from "bcrypt";
import type { Difficulty, PrismaClient, RecipeTag, Role } from "@prisma/client";

export const SAMPLE_PASSWORD = "password";

export const SAMPLE_USERS = {
  admin: {
    id: "00000000-0000-4000-8000-000000000001",
    email: "admin@hexwhisk.app",
    name: "HexWhisk Admin",
    handle: "hexwhisk_admin",
    role: "ADMIN" as Role,
  },
  moderator: {
    id: "00000000-0000-4000-8000-000000000002",
    email: "moderator@hexwhisk.app",
    name: "HexWhisk Moderator",
    handle: "hexwhisk_mod",
    role: "MODERATOR" as Role,
  },
  mika: {
    id: "00000000-0000-4000-8000-000000000010",
    email: "mika@hexwhisk.app",
    name: "Mika Moon",
    handle: "mikamoon",
    role: "USER" as Role,
    bio: "Soft heart. Spicy recipes. ✦\nTurning midnight cravings into little rituals.",
    location: "Tokyo, JP",
  },
  jules: {
    id: "00000000-0000-4000-8000-000000000011",
    email: "jules@hexwhisk.app",
    name: "Jules Park",
    handle: "julespark",
    role: "USER" as Role,
  },
  luna: {
    id: "00000000-0000-4000-8000-000000000012",
    email: "luna@hexwhisk.app",
    name: "Luna Chen",
    handle: "lunachen",
    role: "USER" as Role,
  },
};

interface SampleRecipe {
  id: string;
  title: string;
  authorId: string;
  cookTimeMinutes: number;
  difficulty: Difficulty;
  servings: number;
  tags: RecipeTag[];
  nutrition: [calories: number, protein: number, carbs: number, fat: number];
  ingredients: [amount: number | null, unit: string, name: string][];
  steps: string[];
  hoursAgo: number;
}

export const SAMPLE_RECIPE_IDS = {
  misoNoodles: "00000000-0000-4000-8000-000000000101",
  strawberryToast: "00000000-0000-4000-8000-000000000102",
  chiliCrispBowl: "00000000-0000-4000-8000-000000000103",
  koreanNoodles: "00000000-0000-4000-8000-000000000104",
  blackSesameNoodles: "00000000-0000-4000-8000-000000000105",
};

const RECIPES: SampleRecipe[] = [
  {
    id: SAMPLE_RECIPE_IDS.misoNoodles,
    title: "Midnight miso noodles",
    authorId: SAMPLE_USERS.mika.id,
    cookTimeMinutes: 20,
    difficulty: "easy",
    servings: 2,
    tags: ["vegetarian", "quick", "dinner"],
    nutrition: [480, 24, 60, 16],
    ingredients: [
      [400, "g", "cooked udon"],
      [240, "g", "firm tofu"],
      [2, "tbsp", "white miso"],
      [1, "tbsp", "tahini"],
      [1, "tbsp", "chili crisp"],
      [2, "piece", "spring onions"],
      [1, "tsp", "sesame seeds"],
      [60, "ml", "noodle water"],
    ],
    steps: [
      "Crisp the tofu. Pat dry and cube. Pan-fry in chili crisp for 6–8 min until golden.",
      "Stir up the sauce. Whisk miso, tahini and noodle water. Boil udon for 2 min; drain.",
      "Toss & top. Toss noodles in sauce. Add tofu, sliced spring onions and sesame. Serve hot.",
    ],
    hoursAgo: 3,
  },
  {
    id: SAMPLE_RECIPE_IDS.strawberryToast,
    title: "Strawberry moon toast",
    authorId: SAMPLE_USERS.mika.id,
    cookTimeMinutes: 10,
    difficulty: "easy",
    servings: 1,
    tags: ["sweet", "quick", "vegetarian"],
    nutrition: [320, 12, 42, 11],
    ingredients: [
      [2, "piece", "slices of sourdough"],
      [80, "g", "ricotta"],
      [6, "piece", "strawberries"],
      [1, "tsp", "honey"],
    ],
    steps: [
      "Toast the bread until crisp at the edges.",
      "Spread ricotta and top with sliced strawberries.",
      "Drizzle with honey and serve right away.",
    ],
    hoursAgo: 26,
  },
  {
    id: SAMPLE_RECIPE_IDS.chiliCrispBowl,
    title: "Chili-crisp rice bowl",
    authorId: SAMPLE_USERS.jules.id,
    cookTimeMinutes: 25,
    difficulty: "medium",
    servings: 2,
    tags: ["spicy", "dinner", "highProtein"],
    nutrition: [520, 26, 64, 18],
    ingredients: [
      [300, "g", "cooked rice"],
      [200, "g", "edamame"],
      [2, "piece", "eggs"],
      [2, "tbsp", "chili crisp"],
    ],
    steps: [
      "Warm the rice and edamame.",
      "Fry the eggs until the edges crisp.",
      "Top the rice with eggs and chili crisp.",
    ],
    hoursAgo: 50,
  },
  {
    id: SAMPLE_RECIPE_IDS.koreanNoodles,
    title: "Korean-style noodles",
    authorId: SAMPLE_USERS.jules.id,
    cookTimeMinutes: 15,
    difficulty: "easy",
    servings: 2,
    tags: ["vegetarian", "quick", "spicy"],
    nutrition: [467, 21, 66, 12],
    ingredients: [
      [200, "g", "wheat noodles"],
      [2, "tbsp", "gochujang"],
      [1, "piece", "cucumber"],
      [null, "piece", "salt to taste"],
    ],
    steps: [
      "Cook the noodles and rinse under cold water.",
      "Toss with gochujang sauce.",
      "Top with sliced cucumber.",
    ],
    hoursAgo: 6,
  },
  {
    id: SAMPLE_RECIPE_IDS.blackSesameNoodles,
    title: "Black sesame noodles",
    authorId: SAMPLE_USERS.jules.id,
    cookTimeMinutes: 15,
    difficulty: "easy",
    servings: 2,
    tags: ["vegetarian", "quick", "highProtein"],
    nutrition: [460, 20, 58, 17],
    ingredients: [
      [200, "g", "soba noodles"],
      [2, "tbsp", "black sesame paste"],
      [150, "g", "tofu"],
    ],
    steps: [
      "Cook the soba and rinse.",
      "Whisk sesame paste with a splash of noodle water.",
      "Toss everything together and top with tofu.",
    ],
    hoursAgo: 12,
  },
];

export const SAMPLE_COMMENT_IDS = {
  lunaOnMiso: "00000000-0000-4000-8000-000000000201",
  julesReply: "00000000-0000-4000-8000-000000000202",
  mikaReplyToJules: "00000000-0000-4000-8000-000000000203",
};

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 3_600_000);
}

export async function seedSampleData(prisma: PrismaClient): Promise<void> {
  const password = await bcrypt.hash(SAMPLE_PASSWORD, 10);

  for (const user of Object.values(SAMPLE_USERS)) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { ...user, password, isEnabled: true, isVerified: true },
    });
  }

  for (const recipe of RECIPES) {
    const [calories, proteinGrams, carbsGrams, fatGrams] = recipe.nutrition;
    await prisma.recipe.upsert({
      where: { id: recipe.id },
      update: {},
      create: {
        id: recipe.id,
        title: recipe.title,
        authorId: recipe.authorId,
        cookTimeMinutes: recipe.cookTimeMinutes,
        difficulty: recipe.difficulty,
        servings: recipe.servings,
        tags: recipe.tags,
        steps: recipe.steps,
        calories,
        proteinGrams,
        carbsGrams,
        fatGrams,
        createdAt: hoursAgo(recipe.hoursAgo),
        ingredients: {
          create: recipe.ingredients.map(([amount, unit, name], position) => ({
            amount,
            unit,
            name,
            position,
          })),
        },
      },
    });
  }

  const { mika, jules, luna, moderator } = SAMPLE_USERS;
  const ids = SAMPLE_RECIPE_IDS;
  await prisma.recipeLike.createMany({
    skipDuplicates: true,
    data: [
      { userId: luna.id, recipeId: ids.misoNoodles },
      { userId: jules.id, recipeId: ids.misoNoodles },
      { userId: moderator.id, recipeId: ids.misoNoodles },
      { userId: luna.id, recipeId: ids.koreanNoodles },
      { userId: mika.id, recipeId: ids.koreanNoodles },
      { userId: luna.id, recipeId: ids.chiliCrispBowl },
      { userId: jules.id, recipeId: ids.strawberryToast },
    ],
  });

  await prisma.savedRecipe.createMany({
    skipDuplicates: true,
    data: [
      { userId: mika.id, recipeId: ids.chiliCrispBowl },
      { userId: mika.id, recipeId: ids.koreanNoodles },
    ],
  });

  await prisma.follow.createMany({
    skipDuplicates: true,
    data: [
      { followerId: luna.id, followingId: mika.id },
      { followerId: jules.id, followingId: mika.id },
      { followerId: mika.id, followingId: jules.id },
    ],
  });

  const comments = SAMPLE_COMMENT_IDS;
  await prisma.comment.upsert({
    where: { id: comments.lunaOnMiso },
    update: {},
    create: {
      id: comments.lunaOnMiso,
      recipeId: ids.misoNoodles,
      authorId: luna.id,
      text: "Made this at 1am and zero regrets. The chili crisp tofu is unreal.",
      createdAt: hoursAgo(2),
    },
  });
  await prisma.comment.upsert({
    where: { id: comments.julesReply },
    update: {},
    create: {
      id: comments.julesReply,
      recipeId: ids.misoNoodles,
      authorId: jules.id,
      parentId: comments.lunaOnMiso,
      text: "Try it with a soft egg on top next time!",
      createdAt: hoursAgo(1.5),
    },
  });
  await prisma.comment.upsert({
    where: { id: comments.mikaReplyToJules },
    update: {},
    create: {
      id: comments.mikaReplyToJules,
      recipeId: ids.misoNoodles,
      authorId: mika.id,
      parentId: comments.lunaOnMiso,
      mentionedUserId: jules.id,
      text: "Ooh adding that to the recipe notes ✦",
      createdAt: hoursAgo(1),
    },
  });
  await prisma.commentLike.createMany({
    skipDuplicates: true,
    data: [
      { userId: mika.id, commentId: comments.lunaOnMiso },
      { userId: jules.id, commentId: comments.lunaOnMiso },
    ],
  });
}
