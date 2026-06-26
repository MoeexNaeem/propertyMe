/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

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
    throw new Error("MONGO_URI is missing. Add it to .env.local or env.");
  }

  await mongoose.connect(mongoUri);
  const usersCollection = mongoose.connection.collection("users");

  const now = new Date();
  const hash = async (plain) => bcrypt.hash(plain, 10);

  // Easy-login credentials (override with env if needed)
  const subadminEmail = (process.env.SEED_SUBADMIN_EMAIL || "subadmin@sglanded.test").toLowerCase();
  const subadminPassword = process.env.SEED_SUBADMIN_PASSWORD || "SubAdmin123";
  const agentEmail = (process.env.SEED_AGENT_EMAIL || "agent@sglanded.test").toLowerCase();
  const agentPassword = process.env.SEED_AGENT_PASSWORD || "Agent12345";
  const buyerEmail = (process.env.SEED_BUYER_EMAIL || "buyer@sglanded.test").toLowerCase();
  const buyerPassword = process.env.SEED_BUYER_PASSWORD || "Buyer12345";

  // Optional super admin DB record (real login still uses ADMIN_EMAIL + ADMIN_PASSWORD env)
  const superAdminEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.toLowerCase() : null;
  const superAdminPassword = process.env.ADMIN_PASSWORD || null;

  if (superAdminEmail && superAdminPassword) {
    await usersCollection.updateOne(
      { email: superAdminEmail, role: "admin", adminRole: "super_admin" },
      {
        $set: {
          name: "Super Admin",
          role: "admin",
          adminRole: "super_admin",
          adminStatus: "active",
          password: await hash(superAdminPassword),
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
  }

  await usersCollection.updateOne(
    { email: subadminEmail, role: "admin", adminRole: "sub_admin" },
    {
      $set: {
        name: "Seed Subadmin",
        email: subadminEmail,
        role: "admin",
        adminRole: "sub_admin",
        adminStatus: "active",
        password: await hash(subadminPassword),
        isDeleted: false,
        deletedAt: null,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );

  await usersCollection.updateOne(
    { email: agentEmail },
    {
      $set: {
        name: "Seed Agent",
        email: agentEmail,
        role: "agent",
        phone: "+6591234567",
        ceaRegistrationNumber: "R7654321A",
        designation: "Property Agent",
        isVerified: true,
        verificationStatus: "verified",
        password: await hash(agentPassword),
        isDeleted: false,
        deletedAt: null,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );

  await usersCollection.updateOne(
    { email: buyerEmail },
    {
      $set: {
        name: "Seed Buyer",
        email: buyerEmail,
        role: "buyer",
        isVerified: true,
        verificationStatus: "verified",
        password: await hash(buyerPassword),
        isDeleted: false,
        deletedAt: null,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now },
    },
    { upsert: true }
  );

  console.log("\nSeeded login users:\n");
  if (superAdminEmail && superAdminPassword) {
    console.log(`Super Admin (env-backed): ${superAdminEmail} / ${superAdminPassword}`);
  } else {
    console.log("Super Admin: skipped (ADMIN_EMAIL / ADMIN_PASSWORD not set)");
  }
  console.log(`Sub Admin: ${subadminEmail} / ${subadminPassword}`);
  console.log(`Agent: ${agentEmail} / ${agentPassword}`);
  console.log(`Buyer: ${buyerEmail} / ${buyerPassword}`);
  console.log("\nDone.\n");
}

run()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
