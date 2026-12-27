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

const AMENITIES = [
  { name: "Free Wi-Fi", icon: "Wifi" },
  { name: "Air Conditioning", icon: "Wind" },
  { name: "Smart TV", icon: "Tv" },
];

const BEDS = [
  { name: "Single Bed", capacity: 1 },
  { name: "Double Bed", capacity: 2 },
  { name: "King Size", capacity: 2 },
];

// Every room type gets all amenities; beds are listed as [bed name, quantity].
const ROOM_TYPES = [
  {
    name: "Standard  Room",
    description:
      "Experience refined comfort in our Standard  Room, where minimalist luxury meets functional design. Featuring bespoke furnishings and a serene atmosphere, this room offers the perfect sanctuary for solo travelers or couples seeking a sophisticated stay in the heart of the city.",
    base_price: 145,
    max_occupancy: 2,
    size_m2: 28,
    beds: [["Double Bed", 1]],
    images: [
      ["para.jpg", "Main bedroom area with elegant decor"],
      ["thebath.jpg", "Modern luxury bathroom with premium finishes"],
      ["standard_one.jpg", "Detailed view of the standard room interior"],
    ],
  },
  {
    name: "Deluxe Serenity Room",
    description:
      "Our Deluxe Room is the epitome of sophisticated living, offering expanded space and curated aesthetic details. Designed for guests who appreciate the finer things, it features premium views, high-end finishes, and a spacious layout that balances grand elegance with the intimate warmth of a private residence.",
    base_price: 195,
    max_occupancy: 2,
    size_m2: 42,
    beds: [["King Size", 1]],
    images: [
      ["treta.jpg", "Panoramic view of the Deluxe Serenity Room"],
      ["thebedthree.jpg", "Close-up of the premium bedding and textures"],
      ["thebaththree.jpg", "Spacious deluxe bathroom with walk-in shower"],
      ["detailsthree.jpg", "Architectural details and interior accents"],
    ],
  },
  {
    name: "Family Haven Suite",
    description:
      "Designed with the modern family in mind, the Family Haven Suite provides ample space and versatile sleeping arrangements without compromising on elegance. This expansive suite offers a harmonious blend of shared areas and private corners, ensuring that both parents and children enjoy a restful stay with all the luxury comforts of Mansio.",
    base_price: 280,
    max_occupancy: 4,
    size_m2: 55,
    beds: [["King Size", 1], ["Single Bed", 2]],
    images: [
      ["dyta.jpg", "Spacious family suite living and sleeping area"],
      ["thebedtwo.jpg", "Multiple bed arrangement for family comfort"],
      ["thebathtwo.jpg", "Family-sized bathroom with premium amenities"],
      ["detailstwo.jpg", "Interior design accents and safety features"],
    ],
  },
  {
    name: "Mansio Presidential Suite",
    description:
      "The crown jewel of our hotel, the Presidential Suite offers an unparalleled level of luxury and privacy. This expansive residence features a separate grand living area, a master bedroom with panoramic views, and a spa-like bathroom sanctuary. Designed for those who demand the extraordinary, every corner reflects master craftsmanship and the timeless elegance that defines the Mansio heritage.",
    base_price: 550,
    max_occupancy: 2,
    size_m2: 120,
    beds: [["King Size", 1]],
    images: [
      ["katerta.jpg", "Grand entrance and master bedroom of the Presidential Suite"],
      ["livingfour.jpg", "Expansive private living room with designer furnishings"],
      ["thebathfour.jpg", "Ultra-luxury bathroom featuring premium marble and spa facilities"],
      ["detailsfour.jpg", "Bespoke architectural details and high-end accents"],
    ],
  },
] as const;

const IMAGE_BASE_URL = "https://www.epidamn.com/assets/images/";

const ROOMS = [
  { room_number: "101", floor: 2, type: "Standard  Room" },
  { room_number: "102", floor: 2, type: "Deluxe Serenity Room" },
  { room_number: "103", floor: 2, type: "Deluxe Serenity Room" },
  { room_number: "104", floor: 2, type: "Deluxe Serenity Room" },
];

const MEAL_PLANS = [
  { name: "Bed & Breakfast", description: "Buffet breakfast included every morning", price_per_night: 12 },
  { name: "Half Board", description: "Breakfast and dinner included", price_per_night: 28 },
  { name: "Full Board", description: "Breakfast, lunch and dinner included", price_per_night: 45 },
  { name: "All Inclusive", description: "All meals, snacks and non-alcoholic drinks included", price_per_night: 65 },
];

const SERVICE_CATEGORIES = [
  { name: "Food & Beverage", description: "Room service, minibar restocking and in-room dining", sort_order: 1 },
  { name: "Spa and Wellnes", description: "Massage, sauna, facial treatments and relaxation packages", sort_order: 2 },
  { name: "Laundry", description: "Washing, ironing and dry cleaning services", sort_order: 3 },
  { name: "Transport", description: "Airport transfers, taxi and car rental arrangements", sort_order: 4 },
];

// available_from/until are set only when the service is not available 24h.
const EXTRA_SERVICES = [
  { name: "Room Service", price: 5, category: "Food & Beverage", hours: ["07:00", "23:00"] },
  { name: "Minibar Restock", price: 10, category: "Food & Beverage" },
  { name: "Breakfast in Room", price: 12, category: "Food & Beverage", hours: ["07:00", "11:00"] },
  { name: "Swedish Massage (60 min)", price: 60, category: "Spa and Wellnes", hours: ["09:00", "20:00"] },
  { name: "Laundry per Bag", price: 15, category: "Laundry" },
  { name: "Airport Transfer", price: 35, category: "Transport" },
] as const;

// Hotel catalogue (rooms, prices, services). Safe to run many times: existing rows are kept.
async function seedCatalog() {
  for (const a of AMENITIES) {
    await prisma.amenity.upsert({ where: { name: a.name }, update: {}, create: a });
  }
  for (const b of BEDS) {
    await prisma.bed.upsert({ where: { name: b.name }, update: {}, create: b });
  }
  const amenities = await prisma.amenity.findMany({ where: { name: { in: AMENITIES.map((a) => a.name) } } });
  const beds = await prisma.bed.findMany();

  const roomTypeIds = new Map<string, number>();
  for (const t of ROOM_TYPES) {
    const roomType = await prisma.roomType.upsert({
      where: { name: t.name },
      update: {},
      create: {
        name: t.name,
        description: t.description,
        base_price: t.base_price,
        max_occupancy: t.max_occupancy,
        size_m2: t.size_m2,
      },
    });
    roomTypeIds.set(t.name, roomType.id);

    await prisma.roomTypeAmenity.createMany({
      data: amenities.map((a) => ({ room_type_id: roomType.id, amenity_id: a.id })),
      skipDuplicates: true,
    });
    await prisma.roomTypeBed.createMany({
      data: t.beds.map(([bedName, quantity]) => ({
        room_type_id: roomType.id,
        bed_id: beds.find((b) => b.name === bedName)!.id,
        quantity,
      })),
      skipDuplicates: true,
    });

    if ((await prisma.roomImage.count({ where: { room_type_id: roomType.id } })) === 0) {
      await prisma.roomImage.createMany({
        data: t.images.map(([file, alt_text], i) => ({
          room_type_id: roomType.id,
          url: IMAGE_BASE_URL + file,
          alt_text,
          is_primary: i === 0,
        })),
      });
    }
  }
  console.log("Room types, amenities, beds created");

  for (const r of ROOMS) {
    await prisma.room.upsert({
      where: { room_number: r.room_number },
      update: {},
      create: { room_number: r.room_number, floor: r.floor, room_type_id: roomTypeIds.get(r.type)! },
    });
  }
  console.log("Rooms created");

  for (const m of MEAL_PLANS) {
    await prisma.mealPlan.upsert({ where: { name: m.name }, update: {}, create: m });
  }
  console.log("Meal plans created");

  const categoryIds = new Map<string, number>();
  for (const c of SERVICE_CATEGORIES) {
    const category = await prisma.serviceCategory.upsert({ where: { name: c.name }, update: {}, create: c });
    categoryIds.set(c.name, category.id);
  }
  for (const s of EXTRA_SERVICES) {
    const exists = await prisma.extraService.findFirst({ where: { name: s.name } });
    if (exists) continue;
    const hours = "hours" in s ? s.hours : null;
    await prisma.extraService.create({
      data: {
        name: s.name,
        price: s.price,
        category_id: categoryIds.get(s.category)!,
        is_available_24h: !hours,
        available_from: hours?.[0],
        available_until: hours?.[1],
      },
    });
  }
  console.log("Service categories and extra services created");
}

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

  await seedCatalog();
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
