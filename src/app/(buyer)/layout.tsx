import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FC, ReactNode } from "react";

interface BuyerLayoutProps {
  children: ReactNode;
}

const BuyerLayout: FC<BuyerLayoutProps> = ({ children }): ReactNode => {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gray-50">
        {children}
      </main>
      <Footer />
    </>
  );
};

export default BuyerLayout;
