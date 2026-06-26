"use client";

import { FC, ReactNode } from "react";

const WhatsAppFloating: FC = (): ReactNode => {
  return (
    <a
      href="https://wa.me/+65344522480"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="
        fixed bottom-6 right-6 z-50
        flex items-center gap-2
        px-4 py-3
        bg-[#25D366] hover:bg-[#1EBE5D]
        rounded-full shadow-lg
        transition-all duration-300
        hover:scale-105
      "
    >
      {/* WhatsApp Icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        fill="white"
        className="w-5 h-5"
      >
        <path d="M16.002 2.003c-7.732 0-14 6.268-14 14 0 2.47.646 4.87 1.873 6.995L2 30l7.198-1.845A13.94 13.94 0 0 0 16.002 30c7.732 0 14-6.268 14-14s-6.268-13.997-14-13.997zm0 25.497a11.42 11.42 0 0 1-5.82-1.59l-.417-.247-4.27 1.095 1.14-4.162-.272-.43A11.44 11.44 0 1 1 16.002 27.5zm6.29-8.51c-.343-.172-2.03-1.002-2.345-1.115-.314-.114-.543-.172-.772.171-.229.344-.886 1.115-1.087 1.344-.2.229-.4.257-.743.086-.343-.171-1.448-.533-2.757-1.7-1.018-.907-1.705-2.026-1.906-2.37-.2-.343-.021-.528.15-.699.154-.154.343-.4.514-.6.171-.2.229-.343.343-.572.114-.229.057-.429-.029-.6-.086-.171-.772-1.858-1.058-2.545-.28-.673-.566-.582-.772-.592l-.657-.01c-.229 0-.6.086-.915.429-.314.343-1.2 1.172-1.2 2.858 0 1.686 1.23 3.314 1.401 3.543.171.229 2.42 3.7 5.864 5.185.819.353 1.458.564 1.957.722.822.262 1.572.225 2.165.137.66-.098 2.03-.829 2.316-1.629.286-.8.286-1.486.2-1.629-.086-.143-.314-.229-.657-.4z" />
      </svg>

      {/* Text */}
      <span className="text-white text-sm font-semibold leading-none">
        Chat
      </span>
    </a>
  );
};

export default WhatsAppFloating;
