/**
 * AgentCard Component
 * Displays individual agent information with profile image and contact details
 */

"use client";

import Image from "next/image";
import Link from "next/link";
import { Mail, Phone, CheckCircle2 } from "lucide-react";
import { Agent, VerificationStatus } from "@/lib/types/agent";

interface AgentCardProps {
  agent: Agent;
}

export default function AgentCard({ agent }: AgentCardProps) {
  const defaultImage =
    "https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1600&auto=format&fit=crop";
  const profileImageUrl: string = agent.profileImage?.url || defaultImage;
  const isVerified = agent.verificationStatus === VerificationStatus.VERIFIED;

  return (
    <div className="group h-full bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col">
      {/* AGENT IMAGE */}
      <div className="relative h-52 w-full bg-gray-50 overflow-hidden">
        <Image
          src={profileImageUrl}
          alt={agent.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          priority={false}
          onError={(e) => {
            // Fallback if image fails to load
            const img = e.target as HTMLImageElement;
            img.src = defaultImage;
          }}
        />
        {/* VERIFICATION BADGE */}
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm border border-gray-100 px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
          {isVerified && (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
          )}
          <p className="text-[10px] font-semibold text-gray-800">
            {isVerified ? "Verified" : "Pending"}
          </p>
        </div>
      </div>

      {/* AGENT INFO */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col text-center">
        <h3 className="text-lg font-bold text-gray-900 leading-tight">
          {agent.name}
        </h3>

        <p className="text-xs font-semibold text-[#E4000A] mt-1">
          {agent.designation || "Property Agent"}
        </p>

        {agent.ceaRegistrationNumber && (
          <p className="text-[10px] text-gray-500 mt-1.5 font-medium pb-3 border-b border-gray-100">
            CEA Reg: {agent.ceaRegistrationNumber}
          </p>
        )}

        <div className="text-xs mt-3 space-y-2.5 flex-1 flex flex-col items-center">
          {agent.email && (
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#E4000A] shrink-0" />
              <a
                href={`mailto:${agent.email}`}
                className="font-medium text-gray-600 hover:text-[#E4000A] transition-colors duration-200 break-all"
                title={agent.email}
              >
                {agent.email.length > 25
                  ? `${agent.email.substring(0, 22)}...`
                  : agent.email}
              </a>
            </div>
          )}

          {agent.phone && (
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#E4000A] shrink-0" />
              <a
                href={`tel:${agent.phone}`}
                className="font-medium text-gray-600 hover:text-[#E4000A] transition-colors duration-200"
              >
                {agent.phone}
              </a>
            </div>
          )}
        </div>

        {/* CONTACT BUTTONS */}
        <div className="flex flex-col sm:flex-row gap-2 mt-5">
          {agent.phone && (
            <Link
              href={`https://wa.me/${agent.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                `Hi ${agent.name}, I'm interested in your services. Could we discuss available properties?`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 bg-[#E4000A] hover:bg-red-700 text-white text-center font-semibold py-2 px-3 rounded-lg transition-colors duration-200 text-xs shadow-sm"
              title="Contact on WhatsApp"
            >
              WhatsApp
            </Link>
          )}
          <Link
            href={`mailto:${agent.email}`}
            className="flex-1 border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-900 text-center font-semibold py-2 px-3 rounded-lg transition-colors duration-200 text-xs"
            title="Send email"
          >
            Email
          </Link>
        </div>
      </div>
    </div>
  );
}