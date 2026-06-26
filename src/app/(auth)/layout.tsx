import { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps): ReactNode {
  return (
    <>
      {/* Top Navigation */}
      <Navbar />

      {/* Auth Pages Content */}
      <main className="min-h-[calc(100vh-160px)] bg-gray-50 flex items-center justify-center px-4">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </>
  );
}
