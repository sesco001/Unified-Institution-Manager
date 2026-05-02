import { db, usersTable, institutionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "epr_salt_2024").digest("hex");
}

async function seed() {
  console.log("Seeding database...");

  // Create super admin
  const existing = await db.select().from(usersTable).where(eq(usersTable.username, "admin"));
  if (existing.length === 0) {
    await db.insert(usersTable).values({
      username: "admin",
      fullName: "System Administrator",
      email: "admin@institutionpro.co.ke",
      passwordHash: hashPassword("admin123"),
      role: "super_admin",
      isActive: true,
    });
    console.log("Created admin user: admin / admin123");
  } else {
    console.log("Admin user already exists.");
  }

  // Create sample school institution
  const existingInst = await db.select().from(institutionsTable).where(eq(institutionsTable.code, "GFA001"));
  if (existingInst.length === 0) {
    await db.insert(institutionsTable).values({
      name: "Greenfield Academy",
      type: "school",
      code: "GFA001",
      address: "123 Education Lane, Nairobi",
      phone: "+254 700 000001",
      email: "info@greenfield.ac.ke",
      isActive: true,
    });
    console.log("Created sample school: Greenfield Academy (GFA001)");
  }

  // Create sample hospital
  const existingHosp = await db.select().from(institutionsTable).where(eq(institutionsTable.code, "KMH001"));
  if (existingHosp.length === 0) {
    await db.insert(institutionsTable).values({
      name: "Kenya Medical Hospital",
      type: "hospital",
      code: "KMH001",
      address: "456 Health Avenue, Nairobi",
      phone: "+254 700 000002",
      email: "info@kmh.co.ke",
      isActive: true,
    });
    console.log("Created sample hospital: Kenya Medical Hospital (KMH001)");
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
