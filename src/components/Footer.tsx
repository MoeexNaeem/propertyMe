import { FC } from "react";
import { Mail, Phone, MapPin, ArrowRight } from "lucide-react";
import Link from "next/link";

const Footer: FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#050505] text-gray-500 border-t border-gray-900">
      {/* MAIN FOOTER */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          
          {/* BRAND SECTION (Span 4) */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-2 h-6 bg-red-600"></div>
              <h4 className="text-[#A40A0E] text-xl font-bold tracking-tighter uppercase">
                Property<span className="text-[#BB9157]">Me</span>
              </h4>
            </div>
            <p className="text-sm leading-relaxed max-w-xs mb-8">
              Singapore's premier portal for exclusive landed real estate. 
              We provide data-driven insights and discreet brokerage services.
            </p>
            <div className="flex gap-4">
              {/* Crisp Social Placeholder squares */}
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-8 h-8 border border-gray-800 flex items-center justify-center hover:border-red-600 transition-colors cursor-pointer">
                  <div className="w-1 h-1 bg-gray-600" />
                </div>
              ))}
            </div>
          </div>

          {/* QUICK LINKS (Span 2) */}
          <div className="lg:col-span-2">
            <h4 className="text-white text-[10px] font-bold tracking-[0.3em] mb-8 uppercase">
              Navigation
            </h4>
            <ul className="space-y-4 text-xs font-medium uppercase tracking-widest">
              <li>
                <Link href="/listings" className="hover:text-red-500 transition-colors flex items-center gap-2 group">
                  <ArrowRight size={12} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  Listings
                </Link>
              </li>
              <li>
                <Link href="/agents" className="hover:text-red-500 transition-colors flex items-center gap-2 group">
                  <ArrowRight size={12} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  Our Agents
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-red-500 transition-colors flex items-center gap-2 group">
                  <ArrowRight size={12} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* DISTRICTS (Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="text-white text-[10px] font-bold tracking-[0.3em] mb-8 uppercase">
              Prime Districts
            </h4>
            <ul className="space-y-4 text-xs font-medium uppercase tracking-widest">
              <li>
                <Link href="/listings?district=D10" className="hover:text-white transition-colors">D10 Bukit Timah</Link>
              </li>
              <li>
                <Link href="/listings?district=D15" className="hover:text-white transition-colors">D15 East Coast</Link>
              </li>
              <li>
                <Link href="/listings?district=D09" className="hover:text-white transition-colors">D09 Orchard / River Valley</Link>
              </li>
            </ul>
          </div>

          {/* CONTACT (Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="text-white text-[10px] font-bold tracking-[0.3em] mb-8 uppercase">
              Inquiries
            </h4>
            <ul className="space-y-6 text-xs">
              <li className="flex items-start gap-4">
                <MapPin size={16} className="text-red-600 shrink-0" />
                <span className="leading-relaxed">123 Orchard Road, Level 15<br />Singapore 238888</span>
              </li>
              <li className="flex items-center gap-4">
                <Phone size={16} className="text-red-600 shrink-0" />
                <span className="font-bold text-gray-300">+65 6123 4567</span>
              </li>
              <li className="flex items-center gap-4 group">
                <Mail size={16} className="text-red-600 shrink-0" />
                <a href="mailto:info@sglanded.com" className="hover:text-white transition-colors border-b border-gray-800 pb-1">
                  info@sglanded.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="border-t border-gray-900 bg-black">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row justify-between items-center text-[10px] uppercase tracking-[0.2em] font-bold">
          <span className="text-gray-600">
            © {currentYear} <span className="text-gray-400">PropertyMe</span>. Private & Confidential.
          </span>
          <div className="flex gap-8 mt-4 md:mt-0">
            <Link href="/privacy" className="text-gray-600 hover:text-red-500 transition-colors">Privacy</Link>
            <Link href="/terms" className="text-gray-600 hover:text-red-500 transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;