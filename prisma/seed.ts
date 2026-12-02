import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { hashPassword, hashPin } from "../src/lib/auth/password";
import { createGallerySlug } from "../src/lib/gallery/slug";
import { PrismaClient, Role } from "../src/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const demoPin = process.env.DEMO_GALLERY_PIN ?? "482917";

  await prisma.galleryPhoto.deleteMany();
  await prisma.gallery.deleteMany();
  await prisma.photo.deleteMany();
  await prisma.eventMember.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await hashPassword("Admin123!");
  const memberPassword = await hashPassword("Member123!");

  const admin = await prisma.user.create({
    data: {
      name: "Elena Vance",
      email: "admin@framevault.demo",
      passwordHash: adminPassword,
      role: Role.ADMIN,
    },
  });

  const member = await prisma.user.create({
    data: {
      name: "Marcus Chen",
      email: "member@framevault.demo",
      passwordHash: memberPassword,
      role: Role.TEAM_MEMBER,
    },
  });

  const event = await prisma.event.create({
    data: {
      name: "Sophia & Daniel — Autumn Estate Wedding",
      adminId: admin.id,
    },
  });

  await prisma.eventMember.create({
    data: {
      eventId: event.id,
      userId: member.id,
    },
  });

  const photos = await prisma.$transaction([
    prisma.photo.create({
      data: {
        eventId: event.id,
        uploadedById: member.id,
        filename: "estate-ceremony-01.jpg",
        storageUrl:
          "https://res.cloudinary.com/demo/image/upload/samples/landscapes/nature-mountains.jpg",
        storagePublicId: "samples/landscapes/nature-mountains",
        mimeType: "image/jpeg",
        fileSize: 245000,
        selected: true,
      },
    }),
    prisma.photo.create({
      data: {
        eventId: event.id,
        uploadedById: member.id,
        filename: "golden-hour-portrait-02.jpg",
        storageUrl:
          "https://res.cloudinary.com/demo/image/upload/samples/landscapes/beach-boat.jpg",
        storagePublicId: "samples/landscapes/beach-boat",
        mimeType: "image/jpeg",
        fileSize: 198000,
        selected: true,
      },
    }),
    prisma.photo.create({
      data: {
        eventId: event.id,
        uploadedById: member.id,
        filename: "reception-details-03.jpg",
        storageUrl:
          "https://res.cloudinary.com/demo/image/upload/samples/food/dessert.jpg",
        storagePublicId: "samples/food/dessert",
        mimeType: "image/jpeg",
        fileSize: 164000,
        selected: true,
      },
    }),
    prisma.photo.create({
      data: {
        eventId: event.id,
        uploadedById: member.id,
        filename: "candid-test-frame-04.jpg",
        storageUrl:
          "https://res.cloudinary.com/demo/image/upload/samples/landscapes/architecture-signs.jpg",
        storagePublicId: "samples/landscapes/architecture-signs",
        mimeType: "image/jpeg",
        fileSize: 152000,
        selected: false,
      },
    }),
  ]);

  const slug = createGallerySlug();
  const pinHash = await hashPin(demoPin);

  const gallery = await prisma.gallery.create({
    data: {
      eventId: event.id,
      slug,
      pinHash,
      published: true,
      publishedAt: new Date(),
    },
  });

  await prisma.galleryPhoto.createMany({
    data: photos
      .filter((photo) => photo.selected)
      .map((photo) => ({
        galleryId: gallery.id,
        photoId: photo.id,
      })),
  });

  console.log("Seed completed.");
  console.log("Admin: admin@framevault.demo / Admin123!");
  console.log("Team Member: member@framevault.demo / Member123!");
  console.log(`Demo gallery: /gallery/${slug}`);
  console.log(`Demo PIN: ${demoPin}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
