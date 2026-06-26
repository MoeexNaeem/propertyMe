import { ShieldCheck, Users, Home, Sliders, LucideIcon } from "lucide-react";
import { FC, ReactNode } from "react";

interface WhyChooseItem {
  icon: LucideIcon;
  title: string;
  text: string;
}

const WhyChoose: FC = (): ReactNode => {
  const items: readonly WhyChooseItem[] = [
    {
      icon: ShieldCheck,
      title: "Verified Listings",
      text: "Every property is manually vetted and updated daily for accuracy.",
    },
    {
      icon: Users,
      title: "Trusted Agents",
      text: "Experienced specialists deeply rooted in the landed property market.",
    },
    {
      icon: Home,
      title: "Exclusive Inventory",
      text: "Access to premium bungalows, terraces, and off-market semi-detached homes.",
    },
    {
      icon: Sliders,
      title: "Advanced Search",
      text: "Precision filtering tools designed specifically for landed requirements.",
    },
  ];

  return (
    <section className="bg-white py-24">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header Section */}
        <div className="flex flex-col items-center text-center mb-16">
          <span className="text-red-600 text-[10px] font-bold uppercase tracking-[0.2em] mb-3">
            Premium Excellence
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight">
            Why Choose PropertyMe
          </h2>
          <div className="w-12 h-1 bg-red-600 mt-6 mb-4"></div>
          <p className="text-gray-500 max-w-xl text-sm md:text-base">
            We provide a refined, data-driven approach to Singapore's most prestigious real estate market.
          </p>
        </div>

        {/* Grid Section */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-gray-200 border border-gray-200 rounded-sm overflow-hidden shadow-sm">
          {items.map((i: WhyChooseItem) => (
            <div
              key={i.title}
              className="group bg-white p-8 transition-all duration-300 hover:bg-gray-50 relative"
            >
              {/* Top Accent Line */}
              <div className="absolute top-0 left-0 w-full h-[3px] bg-transparent group-hover:bg-red-600 transition-all duration-300" />
              
              {/* Icon Box */}
              <div className="w-12 h-12 bg-white border border-gray-100 flex items-center justify-center rounded-sm mb-6 shadow-sm group-hover:border-red-200 transition-colors duration-300">
                <i.icon size={24} strokeWidth={1.5} className="text-red-600" />
              </div>

              {/* Text Content */}
              <h3 className="font-bold text-gray-900 text-lg mb-3 tracking-tight group-hover:text-red-600 transition-colors">
                {i.title}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                {i.text}
              </p>

              {/* Bottom Decorative Element */}
              <div className="mt-6 flex items-center opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                 <div className="w-4 h-[1px] bg-red-600"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChoose;