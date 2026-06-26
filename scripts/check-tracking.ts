/* eslint-disable no-console */
import { readFileSync, existsSync } from "fs";
import path from "path";
import mongoose from "mongoose";
import ContactSubmission from "../src/lib/models/ContactSubmission";
import Property from "../src/lib/models/Property";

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

async function check() {
  loadEnvFileIfPresent(".env.local");
  loadEnvFileIfPresent(".env");

  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI not found in .env.local or .env");

  await mongoose.connect(uri);
  console.log("Connected\n");

  const submissions = await ContactSubmission.find({
    eventType: {
      $in: ["whatsapp_click", "phone_click", "email_click", "contact_form"],
    },
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  console.log("=== Last 10 tracking events ===");
  if (submissions.length === 0) {
    console.log("None found — have you rebuilt and clicked yet?");
  }
  for (const s of submissions) {
    console.log(`
  eventType:  ${s.eventType}
  source:     ${s.source}
  agentId:    ${s.agentId ?? "none"}
  propertyId: ${s.propertyId ?? "none"}
  createdAt:  ${s.createdAt}
    `);
  }

  const props = await Property.find({
    $or: [
      { viewCount: { $gt: 0 } },
      { whatsappClickCount: { $gt: 0 } },
      { phoneClickCount: { $gt: 0 } },
      { emailClickCount: { $gt: 0 } },
      { contactFormCount: { $gt: 0 } },
    ],
  })
    .select(
      "propertyTitle viewCount whatsappClickCount phoneClickCount emailClickCount contactFormCount"
    )
    .lean();

  console.log("\n=== Properties with click counts ===");
  if (props.length === 0) {
    console.log("No properties with counts yet");
  }
  for (const p of props) {
    console.log(`
  title:     ${p.propertyTitle}
  views:     ${p.viewCount ?? 0}
  whatsapp:  ${p.whatsappClickCount ?? 0}
  phone:     ${p.phoneClickCount ?? 0}
  email:     ${p.emailClickCount ?? 0}
  contact:   ${p.contactFormCount ?? 0}
    `);
  }

  await mongoose.disconnect();
  console.log("\nDone.");
}

check().catch((err) => {
  console.error(err);
  process.exit(1);
});
