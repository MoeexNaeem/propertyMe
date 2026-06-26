import { cookies } from "next/headers";

export async function POST(): Promise<Response> {
  const cookieStore = await cookies();

  // Delete the token cookie
  cookieStore.set("token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(0), // expire immediately
    path: "/",
  });

  return Response.json({
    message: "Logged out successfully",
  });
}
