import React from "react";

interface BrandMarkProps {
  size?: "sm" | "md";
}

export function BrandMark({ size = "md" }: BrandMarkProps) {
  const iconSize = size === "sm" ? 20 : 22;
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M4 13C4 17.4183 7.58172 21 12 21C16.4183 21 20 17.4183 20 13H4Z"
          fill="#b84a27"
        />
        <rect x="3" y="9.5" width="18" height="2" rx="1" fill="#1f1b16" />
        <path
          d="M9 6.5C9 5.39543 9.89543 4.5 11 4.5H13C14.1046 4.5 15 5.39543 15 6.5V9.5H9V6.5Z"
          stroke="#1f1b16"
          strokeWidth="1.5"
        />
      </svg>
      <span
        className={`font-medium tracking-[-0.01em] text-[#1f1b16] ${
          size === "sm" ? "text-[16px]" : "text-[18px]"
        }`}
      >
        Messhall
      </span>
    </span>
  );
}
