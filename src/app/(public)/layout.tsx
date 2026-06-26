import { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// ============ TYPES & INTERFACES ============

interface PublicLayoutProps {
  children: ReactNode;
}

// ============ COMPONENT ============

export default function PublicLayout({ children }: PublicLayoutProps): ReactNode {
  return (
    <>
      {/* SITE NAVBAR */}
      <Navbar />

      {/* PAGE CONTENT */}
      <main className="min-h-screen bg-white">{children}</main>

      {/* SITE FOOTER */}
      <Footer />
    </>
  );
}
