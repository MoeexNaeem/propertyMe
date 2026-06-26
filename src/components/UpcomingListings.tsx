import PropertyCard from "./PropertyCard";
import { FC, ReactNode } from "react";

interface IProperty {
  id?: string;
  _id?: string;
  propertyTitle?: string;
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  district?: string;
  images?: string[];
  status?: string;
}

interface UpcomingListingsProps {
  properties: IProperty[];
}

const UpcomingListings: FC<UpcomingListingsProps> = ({ properties }): ReactNode => {
  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">Upcoming & New Listings</h2>
            <p className="text-gray-500 text-sm">
              Fresh properties just added to the market
            </p>
          </div>
          <span className="text-red-600 text-sm cursor-pointer">
            View All →
          </span>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          {properties.map((p: IProperty) => (
            <PropertyCard key={p.id || p._id} property={p} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default UpcomingListings;
