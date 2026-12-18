import { prisma } from "./lib/prisma";

async function main() {
  try {
    await prisma.$connect();
    console.log("Connected to the database");
    await prisma.$disconnect();
  } catch (e) {
    console.error("Database connection error:", e);
  }
}

main();
