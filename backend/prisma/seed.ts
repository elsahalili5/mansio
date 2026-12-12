import bcrypt from "bcrypt";
import { prisma } from "@lib/prisma.ts";

const BCRYPT_ROUNDS = 10;
const ADMIN_EMAIL = "admin@mansio.com";
const ADMIN_PASSWORD = "admin123";

const ROLES = [
  { name: "ADMIN", normalized_name: "admin", description: "Full access" },
  { name: "MANAGER", normalized_name: "manager", description: "Hotel manager" },
  { name: "RECEPTIONIST", normalized_name: "receptionist", description: "Front desk" },
  { name: "HOUSEKEEPING", normalized_name: "housekeeping", description: "Room management" },
  { name: "GUEST", normalized_name: "guest", description: "Hotel guest" },
];

async function main() {
  await prisma.role.createMany({ data: ROLES, skipDuplicates: true });
  console.log("Roles created");

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: {
      first_name: "Super",
      last_name: "Admin",
      email: ADMIN_EMAIL,
      password_hash: await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS),
      status: "ACTIVE",
      email_confirmed: true,
    },
  });
  console.log("Admin user created");

  const adminRole = await prisma.role.findUnique({ where: { name: "ADMIN" } });
  if (!adminRole) {
    throw new Error("ADMIN role missing after seeding roles");
  }

  await prisma.userRole.upsert({
    where: { user_id_role_id: { user_id: admin.id, role_id: adminRole.id } },
    update: {},
    create: { user_id: admin.id, role_id: adminRole.id },
  });
  console.log("Admin role assigned");
}

main()
  .then(() => console.log("Seed finished"))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
