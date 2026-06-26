import { ReactNode } from "react";
import { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

// ============ METADATA ============

export const metadata: Metadata = {
  title: "Contact Us | Premium Real Estate",
  description:
    "Get in touch with our professional real estate agents for buying, selling, or investment opportunities.",
};

// ============ COMPONENT ============

export default function ContactPage(): ReactNode {
  return (
    <section className="bg-(--brand-bg) font-(--brand-font)">
      {/* HEADER (SSR) */}
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="text-5xl font-bold text-gray-900">
          Get in Touch
        </h1>
        <p className="mt-4 text-lg text-gray-900 max-w-2xl mx-auto">
          Whether you're buying, selling, or investing — our team of real estate
          experts is here to help you find your perfect property.
        </p>
      </div>

      {/* FORM CARD (Client Component inside SSR) */}
      <div className="max-w-3xl mx-auto px-6 pb-24">
        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <ContactForm source="contact_page" />
        </div>
      </div>
    </section>
  );
}
