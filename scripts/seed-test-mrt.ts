/**
 * Test seed script — MRT display + cobroke visibility
 * Run with: npx tsx scripts/seed-test-mrt.ts
 * Deletes test properties on re-run before inserting fresh ones.
 */

/* eslint-disable no-console */
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import User from "../src/lib/models/User";
import Property, {
  PropertyStatus,
  PropertyDistrict,
  PropertyCondition,
} from "../src/lib/models/Property";

const SEED_TAG = "SEED_TEST_MRT";

function loadEnvFileIfPresent(filename: string): void {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;

  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function seed(): Promise<void> {
  loadEnvFileIfPresent(".env.local");
  loadEnvFileIfPresent(".env");

  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI not found in .env.local");

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  const agent = await User.findOne({
    role: "agent",
    verificationStatus: "verified",
  });

  if (!agent) {
    console.error(
      "No verified agent found. Please approve an agent in admin first."
    );
    process.exit(1);
  }

  console.log(`Using agent: ${agent.name} (${agent.email})`);

  const deleted = await Property.deleteMany({
    propertyTitle: { $regex: SEED_TAG },
  });
  console.log(`Cleaned up ${deleted.deletedCount} previous test properties`);

  const testProperties = [
    {
      propertyTitle: `[${SEED_TAG}] Condo with MRT + Cobroke`,
      price: 1200000,
      bedrooms: 3,
      bathrooms: 2,
      landSize: 1200,
      propertyType: "Condominium",
      district: PropertyDistrict.D19,
      location: "Kovan",
      houseNumber: "123",
      streetName: "Upper Serangoon Road",
      unitNumber: "#08-22",
      nearMrt: "NE13 Kovan MRT",
      walkingMinutesToNearestMrt: 7,
      status: PropertyStatus.APPROVED,
      agentId: agent._id,
      openToCobroke: true,
      cobrokeHideListingAgent: true,
      images: [],
      condition: PropertyCondition.RENOVATED,
      tenure: "99-year Leasehold",
      facing: "North",
    },
    {
      propertyTitle: `[${SEED_TAG}] Landed with MRT, no Cobroke`,
      price: 3500000,
      bedrooms: 4,
      bathrooms: 3,
      landSize: 3200,
      propertyType: "Terraced House",
      district: PropertyDistrict.D15,
      location: "East Coast",
      houseNumber: "45",
      streetName: "Joo Chiat Road",
      nearMrt: "EW8/CC9 Paya Lebar MRT",
      walkingMinutesToNearestMrt: 12,
      status: PropertyStatus.APPROVED,
      agentId: agent._id,
      openToCobroke: false,
      cobrokeHideListingAgent: false,
      images: [],
      condition: PropertyCondition.RENOVATED,
      tenure: "Freehold",
      facing: "South",
    },
    {
      propertyTitle: `[${SEED_TAG}] HDB no MRT data`,
      price: 450000,
      bedrooms: 3,
      bathrooms: 2,
      landSize: 980,
      propertyType: "4A",
      district: PropertyDistrict.D12,
      location: "Toa Payoh",
      houseNumber: "Blk 123",
      streetName: "Toa Payoh Lorong 1",
      unitNumber: "#05-12",
      status: PropertyStatus.APPROVED,
      agentId: agent._id,
      openToCobroke: false,
      images: [],
      condition: PropertyCondition.RENOVATED,
      tenure: "99-year Leasehold",
      facing: "East",
    },
    {
      propertyTitle: `[${SEED_TAG}] Condo walk=0 edge case`,
      price: 950000,
      bedrooms: 2,
      bathrooms: 2,
      landSize: 800,
      propertyType: "Apartment",
      district: PropertyDistrict.D01,
      location: "Raffles Place",
      houseNumber: "1",
      streetName: "Raffles Place",
      unitNumber: "#22-01",
      nearMrt: "EW14/NS26 Raffles Place MRT",
      walkingMinutesToNearestMrt: 0,
      status: PropertyStatus.APPROVED,
      agentId: agent._id,
      openToCobroke: true,
      cobrokeHideListingAgent: false,
      images: [],
      condition: PropertyCondition.ORIGINAL,
      tenure: "Freehold",
      facing: "West",
    },
  ];

  const inserted = await Property.insertMany(testProperties);
  console.log(`\nInserted ${inserted.length} test properties:`);
  inserted.forEach((p) => {
    console.log(`  - ${p.propertyTitle} → ID: ${p._id}`);
  });

  console.log("\n--- What to check on /listings ---");
  console.log(
    "Case 1: Should show '7 mins walk to NE13 Kovan MRT' + Co-broke pill (agents only)"
  );
  console.log(
    "Case 2: Should show '12 mins walk to EW8/CC9 Paya Lebar MRT' — no Co-broke pill"
  );
  console.log("Case 3: Should show NO MRT line at all");
  console.log("Case 4: Should show NO MRT line (walkingMinutes = 0)");

  await mongoose.disconnect();
  console.log("\nDone. Open http://localhost:3000/listings to verify.");
}

seed().catch((err: unknown) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
