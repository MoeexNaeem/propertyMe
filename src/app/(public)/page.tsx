import { ReactNode } from "react";
import HeroSearch from "@/components/HeroSearch";
import DistrictSection from "@/components/DistrictSection";
import WhyChoose from "@/components/WhyChoose";
import CTASection from "@/components/CTASection";
import PricingSection from "@/components/PricingSection";
import WhatsAppFloating from "@/components/WhatsAppFloating";
import type { Property } from "@/data/properties";

// ============ TYPES & INTERFACES ============

interface PropertyApiResponse {
  id?: string;
  price: number | string;
  status: string;
  [key: string]: unknown;
}

interface PropertiesResponse {
  properties?: PropertyApiResponse[];
  success?: boolean;
  error?: string;
  [key: string]: unknown;
}

// ============ FUNCTIONS ============

async function getProperties(): Promise<PropertyApiResponse[]> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL}/api/agent/properties`,
      {
        next: { revalidate: 60 }, // Cache for 60 seconds for better performance
      },
    );

    if (!res.ok) {
      throw new Error("Failed to fetch properties");
    }

    const data = (await res.json()) as PropertiesResponse;
    // Only return properties with status 'approved', type-safe
    if (!data || !Array.isArray(data.properties)) return [];
    return (data.properties as PropertyApiResponse[]).filter(
      (p: PropertyApiResponse): boolean =>
        typeof p === "object" &&
        p !== null &&
        (p.status as string) === "approved",
    );
  } catch (error: unknown) {
    console.error(error);
    return [];
  }
}

// ============ COMPONENT ============

export default async function HomePage(): Promise<ReactNode> {
  const properties: PropertyApiResponse[] = await getProperties();
  const featuredProperties: PropertyApiResponse[] = properties
    .filter((p: PropertyApiResponse): boolean => Number(p.price) > 30000)
    .slice(0, 4);

  // Cast to Property type for DistrictSection component
  // The API response should conform to the Property interface in production
  const typedProperties = featuredProperties as unknown as readonly Property[];

  return (
    <>
      <HeroSearch />

      <DistrictSection
        title="Featured Landed Homes"
        link="/listings"
        properties={typedProperties}
      />

      {/* <DistrictSection
        title="District 9"
        link="/listings?district=District+9"
        properties={properties.filter(
          (p) => p.details?.district === "District 9"
        )}
      /> */}

      <WhyChoose />
      <PricingSection />
      <CTASection />
      <WhatsAppFloating />
    </>
  );
}
