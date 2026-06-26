'use client';

import { FC } from "react";
import PropertyCard from "./PropertyCard";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Property } from "@/data/properties";

// ============ TYPES ============

interface DistrictSectionProps {
  title: string;
  link?: string;
  properties: ReadonlyArray<Property>;
}

// ============ COMPONENT ============

const DistrictSection: FC<DistrictSectionProps> = ({
  title,
  link,
  properties,
}) => {
  if (!properties || properties.length === 0) return null;

  return (
    <section className="py-16 bg-gradient-to-b from-white to-slate-50">
      <div className="max-w-7xl mx-auto px-6">
        {/* HEADER */}
        <div className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 tracking-tight">
              {title}
            </h2>
            <div className="h-1 w-12 bg-gradient-to-r from-red-600 to-red-500 mt-3 rounded-full"></div>
          </div>

          {link && (
            <Link href={link}>
              <button className="group flex items-center gap-2 text-red-600 hover:text-red-700 font-semibold transition-all duration-300 hover:gap-3">
                View All
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </button>
            </Link>
          )}
        </div>

        {/* GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {properties.map((property, index) => (
            <PropertyCard 
              key={(property as any)._id || (property as any).id || index} 
              property={property}
              onFavoriteChange={() => {}}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default DistrictSection;
