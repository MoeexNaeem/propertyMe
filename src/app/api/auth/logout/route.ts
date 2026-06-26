import { cookies } from "next/headers";

export async function POST(req: Request): Promise<Response> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("token");

    return Response.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (err: unknown) {
    console.error("Logout error:", err);
    return Response.json(
      { error: "Logout failed" },
      { status: 500 }
    );
  }
}
