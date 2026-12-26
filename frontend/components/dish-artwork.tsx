"use client";

import React, { useState } from "react";
import type { DishArtworkId } from "@/lib/student-store";

export function DishArtwork({
  artwork,
  imageUrl,
  alt = "Campus dish",
  className = "w-28 h-28",
}: {
  artwork: DishArtworkId;
  imageUrl?: string;
  alt?: string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string>("");
  const showPhoto = Boolean(imageUrl && imageUrl.trim() && failedUrl !== imageUrl);

  if (showPhoto && imageUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        onError={() => setFailedUrl(imageUrl)}
        className={`${className} object-cover rounded-2xl`}
      />
    );
  }

  switch (artwork) {
    case "thali":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="54" ry="12" fill="#09090B" fillOpacity="0.24" />
          <circle cx="80" cy="80" r="58" fill="#FFFFFF" stroke="#202024" strokeWidth="4" />
          <circle cx="80" cy="80" r="49" fill="#FFFDF9" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="4 3" />
          <ellipse cx="92" cy="95" rx="22" ry="16" fill="#F3E7D3" />
          <circle cx="86" cy="90" r="2" fill="#EA580C" />
          <circle cx="96" cy="95" r="2" fill="#F59E0B" />
          <circle cx="56" cy="64" r="16" fill="#202024" />
          <circle cx="56" cy="64" r="13" fill="#F59E0B" />
          <path d="M51 62 Q56 57 62 63" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="96" cy="56" r="15" fill="#202024" />
          <circle cx="96" cy="56" r="12" fill="#EA580C" />
          <circle cx="93" cy="54" r="3" fill="#FDE68A" />
          <circle cx="100" cy="59" r="2.5" fill="#FFFFFF" />
          <circle cx="55" cy="98" r="15" fill="#DFC394" />
          <circle cx="53" cy="95" r="3" fill="#9A6B38" fillOpacity="0.45" />
          <circle cx="60" cy="102" r="2.5" fill="#9A6B38" fillOpacity="0.45" />
          <ellipse cx="109" cy="84" rx="6" ry="3.5" transform="rotate(-25 109 84)" fill="#F97316" />
        </svg>
      );

    case "oat-cappuccino":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="138" rx="46" ry="10" fill="#09090B" fillOpacity="0.26" />
          <path
            d="M36 122 C42 98, 56 110, 80 112 C104 110, 118 98, 124 122 C110 132, 50 132, 36 122 Z"
            fill="#7C3F1D"
          />
          <path d="M49 46 L111 46 L101 128 L59 128 Z" fill="#141417" />
          <path d="M51 54 L109 54 L107 64 L53 64 Z" fill="#202024" />
          <rect x="44" y="34" width="72" height="12" rx="6" fill="#202024" />
          <rect x="52" y="26" width="56" height="9" rx="4.5" fill="#3A3026" />
          <circle cx="80" cy="86" r="19" fill="#FFFFFF" />
          <circle cx="80" cy="86" r="15" stroke="#F97316" strokeWidth="1.5" />
          <path d="M72 86 H88 L85 95 H75 Z" fill="#202024" />
          <path d="M80 76 C83 79, 83 82, 80 84" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="38" cy="108" rx="5" ry="3.5" transform="rotate(-30 38 108)" fill="#522B16" />
          <ellipse cx="122" cy="98" rx="5" ry="3.5" transform="rotate(20 122 98)" fill="#522B16" />
        </svg>
      );

    case "matcha-latte":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="138" rx="44" ry="10" fill="#09090B" fillOpacity="0.22" />
          <rect x="92" y="18" width="7" height="44" rx="3.5" transform="rotate(14 92 18)" fill="#F97316" />
          <path d="M50 52 L110 52 L100 130 L60 130 Z" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M54 88 L106 88 L100 130 L60 130 Z" fill="#D97706" />
          <path
            d="M52 52 C52 38, 65 32, 80 32 C95 32, 108 38, 108 52 Z"
            fill="#FFFDF9"
          />
          <circle cx="72" cy="40" r="6" fill="#FFFDF9" />
          <circle cx="88" cy="40" r="6" fill="#FFFDF9" />
          <circle cx="80" cy="32" r="7" fill="#FFFDF9" />
          <circle cx="75" cy="98" r="5" fill="#FDE68A" fillOpacity="0.65" />
          <circle cx="89" cy="108" r="6" fill="#FDE68A" fillOpacity="0.55" />
        </svg>
      );

    case "paneer-wrap":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="48" ry="10" fill="#09090B" fillOpacity="0.24" />
          <g transform="rotate(-24 80 82)">
            <rect x="44" y="34" width="72" height="96" rx="24" fill="#E8CFA8" stroke="#202024" strokeWidth="3" />
            <path d="M44 76 L116 76 L116 106 C116 120 105 130 92 130 L68 130 C55 130 44 120 44 106 Z" fill="#FFFFFF" />
            <circle cx="64" cy="44" r="10" fill="#F97316" />
            <circle cx="84" cy="40" r="11" fill="#F59E0B" />
            <circle cx="96" cy="48" r="9" fill="#EA580C" />
            <rect x="66" y="42" width="14" height="14" rx="3" fill="#FFF6DC" stroke="#D97706" strokeWidth="2" />
            <rect x="82" y="46" width="12" height="12" rx="3" fill="#FFF6DC" stroke="#D97706" strokeWidth="2" />
            <path d="M56 62 L104 62" stroke="#B68B4C" strokeWidth="3" strokeLinecap="round" />
            <path d="M58 70 L102 70" stroke="#B68B4C" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case "dosa":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="54" ry="11" fill="#09090B" fillOpacity="0.24" />
          <ellipse cx="80" cy="92" rx="58" ry="38" fill="#141417" />
          <ellipse cx="80" cy="90" rx="52" ry="32" fill="#FDE68A" fillOpacity="0.18" />
          <path d="M30 104 L126 62 L120 104 Z" fill="#D99B3E" stroke="#8F5D1E" strokeWidth="2.5" />
          <path d="M36 102 L122 68" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="52" cy="64" r="14" fill="#FFFFFF" stroke="#202024" strokeWidth="2.5" />
          <circle cx="52" cy="64" r="10" fill="#F59E0B" />
          <circle cx="82" cy="56" r="14" fill="#FFFFFF" stroke="#202024" strokeWidth="2.5" />
          <circle cx="82" cy="56" r="10" fill="#EA580C" />
        </svg>
      );

    case "khichdi":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="48" ry="11" fill="#09090B" fillOpacity="0.24" />
          <path d="M30 74 C30 116, 52 132, 80 132 C108 132, 130 116, 130 74 Z" fill="#202024" />
          <ellipse cx="80" cy="74" rx="50" ry="18" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="68" cy="72" r="5" fill="#EA580C" />
          <circle cx="90" cy="76" r="4" fill="#DC2626" />
          <circle cx="80" cy="68" r="7" fill="#FDE68A" />
          <path d="M62 46 Q58 38 64 30" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <path d="M80 42 Q76 34 82 26" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M98 46 Q94 38 100 30" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "parfait":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="138" rx="40" ry="9" fill="#09090B" fillOpacity="0.22" />
          <path d="M52 54 L108 54 L98 130 L62 130 Z" fill="#FFFFFF" stroke="#202024" strokeWidth="3" />
          <path d="M57 86 L103 86 L100 106 L60 106 Z" fill="#FDBA74" />
          <path d="M59 106 L101 106 L98 128 L62 128 Z" fill="#C68B59" />
          <circle cx="68" cy="48" r="10" fill="#EA580C" />
          <circle cx="86" cy="46" r="11" fill="#F59E0B" />
          <circle cx="96" cy="52" r="8" fill="#F43F5E" />
        </svg>
      );

    case "masala-chai":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="44" ry="10" fill="#09090B" fillOpacity="0.24" />
          <path d="M108 76 C126 76, 126 106, 106 106" stroke="#202024" strokeWidth="8" strokeLinecap="round" />
          <path d="M44 66 L112 66 L104 122 C102 128, 94 132, 78 132 C62 132, 54 128, 52 122 Z" fill="#202024" />
          <ellipse cx="78" cy="66" rx="34" ry="11" fill="#C88B53" stroke="#FFFFFF" strokeWidth="3" />
          <ellipse cx="78" cy="66" rx="8" ry="4" fill="#F97316" />
          <path d="M64 46 Q60 36 66 28" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <path d="M84 44 Q80 34 86 26" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}
