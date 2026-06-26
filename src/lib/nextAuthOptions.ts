import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import type { NextAuthOptions } from "next-auth";
import { cookies } from "next/headers";
import bcrypt from "bcrypt";
import { randomBytes } from "crypto";

// ============ CONFIGURATION ============

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    signIn: async ({
      user,
      profile,
      email,
    }): Promise<boolean | string> => {
      const emailAddress = (user?.email || "").toLowerCase().trim();

      if (!emailAddress) {
        return "/login?error=NoEmail";
      }

      await connectDB();
      let existingUser = await User.findOne({ email: emailAddress });

      if (!existingUser) {
        const cookieStore = await cookies();
        const requestedRole = cookieStore.get("googleSignInUserType")?.value;
        const role = requestedRole === "agent" ? "agent" : "buyer";
        const fallbackName = emailAddress.split("@")[0] || "Google User";
        const name = user?.name?.trim() || fallbackName;
        const imageUrl = user?.image || (profile as { picture?: string } | undefined)?.picture;
        const password = await bcrypt.hash(randomBytes(32).toString("hex"), 10);

        existingUser = await User.create({
          name,
          email: emailAddress,
          password,
          role,
          profileImage: imageUrl ? { url: imageUrl } : undefined,
          ...(role === "agent"
            ? {
                designation: "Property Agent",
                isVerified: false,
                verificationStatus: "pending",
              }
            : {
                isVerified: true,
                buyerProfile: {
                  interests: [],
                  maxBudget: undefined,
                  minBudget: undefined,
                },
              }),
        });
      }

      // Prevent admins from using public Google login flow (they have their own portal).
      if (existingUser.role === "admin") {
        return "/login?error=Unauthorized";
      }

      // Pass role & id through to the JWT token via the user object.
      user.id = existingUser._id.toString();
      (user as any).role = existingUser.role;
      user.name = existingUser.name;
      user.email = existingUser.email;
      user.image = existingUser.profileImage?.url
        ? existingUser.profileImage.url
        : existingUser.profileImage
          ? (existingUser.profileImage as unknown as string)
          : user.image;

      return true;
    },

    jwt: async ({ token, user }) => {
      // On first sign in, populate the token with our user info.
      if (user) {
        token.id = user.id;
        (token as any).role = (user as any).role;
        token.name = user.name;
        token.email = user.email;
        token.picture = user.image;
      }
      return token;
    },

    session: async ({ session, token }) => {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = (token as any).role;
        if (token.picture) {
          session.user.image = token.picture;
        }
      }

      return session;
    },
  },
};

export default NextAuth(authOptions);
