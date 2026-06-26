/* eslint-disable no-console */
import { readFileSync, existsSync } from "fs";
import path from "path";
import mongoose from "mongoose";
import Property from "../src/lib/models/Property";
import User from "../src/lib/models/User";

/**
 * One-off migration cleanup: strips any remaining Cloudinary URLs from
 * Property.images and User.profileImage left over from before the Bunny.net
 * migration. Per project decision, old photos/videos are NOT migrated to
 * Bunny — they're just removed, and agents re-upload fresh media (which now
 * goes to Bunny automatically via /api/upload).
 *
 * Usage:
 *   npx tsx scripts/remove-cloudinary-media.ts          (dry run — reports only)
 *   npx tsx scripts/remove-cloudinary-media.ts --apply  (actually writes changes)
 */

function loadEnvFileIfPresent(filename: string) {
  const envPath = path.join(process.cwd(), filename);
  if (!existsSync(envPath)) return;

  const raw = readFileSync(envPath, "utf8");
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

const isCloudinaryUrl = (url: unknown): boolean =>
  typeof url === "string" && url.includes("res.cloudinary.com");

async function run() {
  loadEnvFileIfPresent(".env.local");
  loadEnvFileIfPresent(".env");

  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI not found in .env.local or .env");

  const apply = process.argv.includes("--apply");

  await mongoose.connect(uri);
  console.log(`Connected. Mode: ${apply ? "APPLY (writing changes)" : "DRY RUN (no changes written)"}\n`);

  // ---------- Properties ----------
  const properties = await Property.find({ images: { $exists: true, $ne: [] } })
    .select("_id propertyTitle images")
    .lean();

  let propertiesAffected = 0;
  let propertyImagesRemoved = 0;

  for (const prop of properties) {
    const images = Array.isArray(prop.images) ? prop.images : [];
    const cloudinaryUrls = images.filter(isCloudinaryUrl);
    if (cloudinaryUrls.length === 0) continue;

    propertiesAffected += 1;
    propertyImagesRemoved += cloudinaryUrls.length;

    console.log(`Property "${prop.propertyTitle ?? prop._id}": removing ${cloudinaryUrls.length} Cloudinary URL(s)`);

    if (apply) {
      const remaining = images.filter((url) => !isCloudinaryUrl(url));
      await Property.updateOne({ _id: prop._id }, { $set: { images: remaining } });
    }
  }

  // ---------- User profile images ----------
  const users = await User.find({ "profileImage.url": { $exists: true } })
    .select("_id name email profileImage")
    .lean();

  let usersAffected = 0;

  for (const user of users) {
    if (!isCloudinaryUrl(user.profileImage?.url)) continue;

    usersAffected += 1;
    console.log(`User "${user.name ?? user.email ?? user._id}": clearing Cloudinary profile image`);

    if (apply) {
      await User.updateOne({ _id: user._id }, { $unset: { profileImage: 1 } });
    }
  }

  console.log("\n=== Summary ===");
  console.log(`Properties affected: ${propertiesAffected} (${propertyImagesRemoved} image URL(s) removed)`);
  console.log(`Users affected:      ${usersAffected} (profile image cleared)`);

  if (!apply) {
    console.log("\nThis was a DRY RUN — nothing was changed.");
    console.log("Re-run with --apply to actually write these changes:");
    console.log("  npx tsx scripts/remove-cloudinary-media.ts --apply");
  } else {
    console.log("\nDone. Changes have been written to the database.");
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});