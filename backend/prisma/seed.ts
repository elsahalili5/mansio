import { prisma } from "@lib/prisma.ts";

async function main() {
  await prisma.user.upsert({
    where: { email: "admin@mansio.dev" },
    update: {},
    create: { email: "admin@mansio.dev", name: "Admin" },
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
