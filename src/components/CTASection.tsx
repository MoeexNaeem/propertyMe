import { FC } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const CTASection: FC = () => {
  return (
    <section
      className="bg-white py-20 px-6"
      aria-labelledby="cta-heading"
    >
      {/* The "Crisp" Frame */}
      <div className="max-w-5xl mx-auto border border-gray-200 bg-[#0A0A0A] p-8 sm:p-16 relative overflow-hidden rounded-sm">
        
        {/* Subtle red accent in the corner */}
        <div className="absolute top-0 right-0 w-24 h-[2px] bg-red-600"></div>
        <div className="absolute top-0 right-0 w-[2px] h-24 bg-red-600"></div>

        <div className="max-w-2xl mx-auto text-center relative z-10">
          <span className="text-red-500 text-[10px] font-bold uppercase tracking-[0.4em] mb-4 block">
            Bespoke Service
          </span>
          
          <h2
            id="cta-heading"
            className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-6 leading-tight"
          >
            Can't Find What You're Looking For?
          </h2>
          
          <p className="text-gray-400 text-base sm:text-lg mb-10 leading-relaxed font-light">
            Our agents specialize in off-market landed opportunities. <br className="hidden sm:block" />
            Let us do the searching for you.
          </p>

          <Link href="/agents" className="inline-block group">
            <button
              className="bg-red-600 text-white px-12 py-4 rounded-sm font-bold text-xs uppercase tracking-[0.2em] transition-all duration-300 group-hover:bg-white group-hover:text-black flex items-center gap-3"
              aria-label="Contact an agent"
            >
              Contact an Agent
              <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </Link>
        </div>

        {/* Bottom Left Accent */}
        <div className="absolute bottom-0 left-0 w-12 h-[1px] bg-gray-800"></div>
        <div className="absolute bottom-0 left-0 w-[1px] h-12 bg-gray-800"></div>
      </div>
    </section>
  );
};

export default CTASection;