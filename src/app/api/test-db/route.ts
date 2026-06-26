import { connectDB } from "@/lib/db";

export async function GET(): Promise<Response> {
  await connectDB();
  return Response.json({ message: "DB connected successfully" });
}
