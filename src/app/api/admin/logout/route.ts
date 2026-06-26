import { cookies } from "next/headers";

export async function POST(): Promise<Response> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("token");

    return Response.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (err: unknown) {
    console.error("Admin logout error:", err);
    return Response.json(
      { error: "Logout failed" },
      { status: 500 }
    );
  }
}

