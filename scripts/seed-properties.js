/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

function loadEnvFileIfPresent(filename) {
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

async function run() {
  loadEnvFileIfPresent(".env.local");
  loadEnvFileIfPresent(".env");

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is missing. Add it to .env.local or .env.");
  }

  await mongoose.connect(mongoUri);

  const usersCollection = mongoose.connection.collection("users");
  const propertiesCollection = mongoose.connection.collection("properties");
  const now = new Date();

  const agentEmail = (process.env.SEED_AGENT_EMAIL || "agent@sglanded.test").toLowerCase();
  const agent = await usersCollection.findOne(
    { email: agentEmail, role: "agent", isDeleted: { $ne: true } },
    { projection: { _id: 1, name: 1, email: 1 } }
  );

  if (!agent?._id) {
    throw new Error(
      `Seed agent not found for ${agentEmail}. Run "npm run seed:users" first.`
    );
  }

  const seedProperties = [
    {
      key: "seed-condo-tanjong-rhu",
      payload: {
        propertyTitle: "Seed Condo at Tanjong Rhu",
        price: 2650000,
        bedrooms: 3,
        bathrooms: 2,
        landSize: 1200,
        propertyType: "Condominium",
        condition: "Renovated",
        tenure: "99-year Leasehold",
        facing: "South East",
        district: "D15 East Coast / Marine Parade",
        location: "Tanjong Rhu",
        houseNumber: "15",
        streetName: "Tanjong Rhu Road",
        unitNumber: "#12-08",
        amenities: ["Lift", "Pool"],
        images: [],
        nearMrt: "TE23 Tanjong Rhu MRT",
        openToCobroke: true,
        cobrokeHideListingAgent: true,
        description: "Seed condo listing used for QA and demo flows.",
        status: "approved",
      },
    },
    {
      key: "seed-landed-bukit-timah",
      payload: {
        propertyTitle: "Seed Terraced House at Bukit Timah",
        price: 4980000,
        bedrooms: 5,
        bathrooms: 4,
        landSize: 3200,
        propertyType: "Terraced House",
        condition: "Original",
        tenure: "Freehold",
        facing: "North",
        district: "D10 Tanglin / Holland / Bukit Timah",
        location: "Bukit Timah",
        houseNumber: "22",
        streetName: "Dunearn Close",
        amenities: ["Granny Room"],
        images: [],
        nearMrt: "DT6 King Albert Park MRT",
        openToCobroke: false,
        cobrokeHideListingAgent: true,
        description: "Seed landed listing used for QA and demo flows.",
        status: "approved",
      },
    },
    {
      key: "seed-hdb-tampines",
      payload: {
        propertyTitle: "Seed HDB at Tampines",
        price: 780000,
        bedrooms: 4,
        bathrooms: 2,
        landSize: 1000,
        propertyType: "4A",
        condition: "Brand New",
        tenure: "99-year Leasehold",
        facing: "East",
        district: "D18 Pasir Ris / Tampines",
        location: "Tampines",
        houseNumber: "501",
        streetName: "Tampines Central 1",
        unitNumber: "#10-233",
        amenities: ["Lift"],
        images: [],
        nearMrt: "DT32/EW2 Tampines MRT",
        openToCobroke: true,
        cobrokeHideListingAgent: false,
        description: "Seed HDB listing used for QA and demo flows.",
        status: "approved",
      },
    },
  ];

  let created = 0;
  let updated = 0;

  for (const item of seedProperties) {
    const filter = { seedKey: item.key, agentId: agent._id };
    const update = {
      $set: {
        ...item.payload,
        seedKey: item.key,
        agentId: agent._id,
        isDeleted: false,
        deletedAt: null,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    };

    const result = await propertiesCollection.updateOne(filter, update, { upsert: true });
    if (result.upsertedCount > 0) created += 1;
    else if (result.modifiedCount > 0 || result.matchedCount > 0) updated += 1;
  }

  console.log("\nSeeded properties for agent:");
  console.log(`Agent: ${agent.email} (${agent.name || "Seed Agent"})`);
  console.log(`Created: ${created}`);
  console.log(`Updated/Matched: ${updated}`);
  console.log("Done.\n");
}

run()
  .catch((err) => {
    console.error("Property seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
