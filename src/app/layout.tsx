// @ts-nocheck
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(appUrl),
  title: "PropertyMe.sg – Properties in Singapore",
  description: "Find your ideal landed property in Singapore",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-white text-gray-900" suppressHydrationWarning>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
