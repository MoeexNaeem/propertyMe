import nodemailer from "nodemailer";

interface TransporterConfig {
  service: string;
  auth: {
    user: string | undefined;
    pass: string | undefined;
  };
}

const config: TransporterConfig = {
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
};

export const transporter = nodemailer.createTransport(config);

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim()
  );
}

export function assertEmailConfigured(): void {
  if (!isEmailConfigured()) {
    throw new Error(
      "Email is not configured. Set EMAIL_USER and EMAIL_PASS in .env.local."
    );
  }
}
