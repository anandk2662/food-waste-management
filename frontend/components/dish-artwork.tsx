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
          <ellipse cx="80" cy="134" rx="54" ry="12" fill="#0D1B0E" fillOpacity="0.22" />
          <circle cx="80" cy="80" r="58" fill="#F6F4EA" stroke="#233F21" strokeWidth="4" />
          <circle cx="80" cy="80" r="49" fill="#FFFDF7" stroke="#90A955" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Rice mound */}
          <ellipse cx="92" cy="95" rx="22" ry="16" fill="#F3EEDB" />
          <circle cx="86" cy="90" r="2" fill="#4C762D" />
          <circle cx="96" cy="95" r="2" fill="#90A955" />
          {/* Dal katori */}
          <circle cx="56" cy="64" r="16" fill="#233F21" />
          <circle cx="56" cy="64" r="13" fill="#E8B84B" />
          <path d="M51 62 Q56 57 62 63" stroke="#90A955" strokeWidth="2.5" strokeLinecap="round" />
          {/* Veg curry katori */}
          <circle cx="96" cy="56" r="15" fill="#233F21" />
          <circle cx="96" cy="56" r="12" fill="#5D8736" />
          <circle cx="93" cy="54" r="3" fill="#E9F4A3" />
          <circle cx="100" cy="59" r="2.5" fill="#E87A64" />
          {/* Phulka */}
          <circle cx="55" cy="98" r="15" fill="#DFC394" />
          <circle cx="53" cy="95" r="3" fill="#A67C47" fillOpacity="0.45" />
          <circle cx="60" cy="102" r="2.5" fill="#A67C47" fillOpacity="0.45" />
          {/* Mint garnish */}
          <ellipse cx="109" cy="84" rx="6" ry="3.5" transform="rotate(-25 109 84)" fill="#4C762D" />
        </svg>
      );

    case "oat-cappuccino":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="138" rx="46" ry="10" fill="#0D1B0E" fillOpacity="0.25" />
          {/* Splash behind cup */}
          <path
            d="M36 122 C42 98, 56 110, 80 112 C104 110, 118 98, 124 122 C110 132, 50 132, 36 122 Z"
            fill="#6D3F22"
          />
          {/* Cup body */}
          <path d="M49 46 L111 46 L101 128 L59 128 Z" fill="#172318" />
          <path d="M51 54 L109 54 L107 64 L53 64 Z" fill="#283B2A" />
          {/* Lid */}
          <rect x="44" y="34" width="72" height="12" rx="6" fill="#233124" />
          <rect x="52" y="26" width="56" height="9" rx="4.5" fill="#324634" />
          {/* Emblem */}
          <circle cx="80" cy="86" r="19" fill="#EADFC8" />
          <circle cx="80" cy="86" r="15" stroke="#4C762D" strokeWidth="1.5" />
          <path d="M72 86 H88 L85 95 H75 Z" fill="#233F21" />
          <path d="M80 76 C83 79, 83 82, 80 84" stroke="#4C762D" strokeWidth="2" strokeLinecap="round" />
          {/* Coffee beans */}
          <ellipse cx="38" cy="108" rx="5" ry="3.5" transform="rotate(-30 38 108)" fill="#4E2A14" />
          <ellipse cx="122" cy="98" rx="5" ry="3.5" transform="rotate(20 122 98)" fill="#4E2A14" />
        </svg>
      );

    case "matcha-latte":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="138" rx="44" ry="10" fill="#0D1B0E" fillOpacity="0.2" />
          {/* Straw */}
          <rect x="92" y="18" width="7" height="44" rx="3.5" transform="rotate(14 92 18)" fill="#4C762D" />
          {/* Clear glass cup */}
          <path d="M50 52 L110 52 L100 130 L60 130 Z" fill="#A9C873" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M54 88 L106 88 L100 130 L60 130 Z" fill="#82A84D" />
          {/* Whipped cream */}
          <path
            d="M52 52 C52 38, 65 32, 80 32 C95 32, 108 38, 108 52 Z"
            fill="#FFFDF6"
          />
          <circle cx="72" cy="40" r="6" fill="#FFFDF6" />
          <circle cx="88" cy="40" r="6" fill="#FFFDF6" />
          <circle cx="80" cy="32" r="7" fill="#FFFDF6" />
          {/* Leaf & pistachio flecks */}
          <ellipse cx="64" cy="40" rx="5" ry="3" transform="rotate(-30 64 40)" fill="#4C762D" />
          <ellipse cx="98" cy="44" rx="4.5" ry="2.5" transform="rotate(25 98 44)" fill="#90A955" />
          <circle cx="75" cy="98" r="5" fill="#C6DC76" fillOpacity="0.55" />
          <circle cx="89" cy="108" r="6" fill="#C6DC76" fillOpacity="0.45" />
        </svg>
      );

    case "paneer-wrap":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="48" ry="10" fill="#0D1B0E" fillOpacity="0.22" />
          {/* Wrap roll */}
          <g transform="rotate(-24 80 82)">
            <rect x="44" y="34" width="72" height="96" rx="24" fill="#E8D2A6" stroke="#233F21" strokeWidth="3" />
            <path d="M44 76 L116 76 L116 106 C116 120 105 130 92 130 L68 130 C55 130 44 120 44 106 Z" fill="#FFFDF7" />
            {/* Filling */}
            <circle cx="64" cy="44" r="10" fill="#4C762D" />
            <circle cx="84" cy="40" r="11" fill="#90A955" />
            <circle cx="96" cy="48" r="9" fill="#E87A64" />
            <rect x="66" y="42" width="14" height="14" rx="3" fill="#FFF6DC" stroke="#D1A654" strokeWidth="2" />
            <rect x="82" y="46" width="12" height="12" rx="3" fill="#FFF6DC" stroke="#D1A654" strokeWidth="2" />
            {/* Grill lines */}
            <path d="M56 62 L104 62" stroke="#B68B4C" strokeWidth="3" strokeLinecap="round" />
            <path d="M58 70 L102 70" stroke="#B68B4C" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case "dosa":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="54" ry="11" fill="#0D1B0E" fillOpacity="0.22" />
          <ellipse cx="80" cy="92" rx="58" ry="38" fill="#1B311C" />
          <ellipse cx="80" cy="90" rx="52" ry="32" fill="#E9F4A3" fillOpacity="0.22" />
          {/* Golden crispy dosa triangle/cone */}
          <path d="M30 104 L126 62 L120 104 Z" fill="#D9A44E" stroke="#8F5D1E" strokeWidth="2.5" />
          <path d="M36 102 L122 68" stroke="#F1CE83" strokeWidth="3" strokeLinecap="round" />
          {/* Chutney bowls */}
          <circle cx="52" cy="64" r="14" fill="#FFFDF6" stroke="#233F21" strokeWidth="2.5" />
          <circle cx="52" cy="64" r="10" fill="#90A955" />
          <circle cx="82" cy="56" r="14" fill="#FFFDF6" stroke="#233F21" strokeWidth="2.5" />
          <circle cx="82" cy="56" r="10" fill="#E87A64" />
        </svg>
      );

    case "khichdi":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="48" ry="11" fill="#0D1B0E" fillOpacity="0.22" />
          {/* Ceramic bowl */}
          <path d="M30 74 C30 116, 52 132, 80 132 C108 132, 130 116, 130 74 Z" fill="#233F21" />
          <ellipse cx="80" cy="74" rx="50" ry="18" fill="#F3C95D" stroke="#FFFDF6" strokeWidth="3" />
          {/* Tempering & herbs */}
          <circle cx="68" cy="72" r="5" fill="#4C762D" />
          <circle cx="90" cy="76" r="4" fill="#E87A64" />
          <circle cx="80" cy="68" r="7" fill="#FFE68A" />
          <ellipse cx="83" cy="66" rx="6" ry="3" transform="rotate(-15 83 66)" fill="#4C762D" />
          {/* Steam */}
          <path d="M62 46 Q58 38 64 30" stroke="#90A955" strokeWidth="3" strokeLinecap="round" />
          <path d="M80 42 Q76 34 82 26" stroke="#90A955" strokeWidth="3" strokeLinecap="round" />
          <path d="M98 46 Q94 38 100 30" stroke="#90A955" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "parfait":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="138" rx="40" ry="9" fill="#0D1B0E" fillOpacity="0.2" />
          <path d="M52 54 L108 54 L98 130 L62 130 Z" fill="#FFFDF7" stroke="#233F21" strokeWidth="3" />
          <path d="M57 86 L103 86 L100 106 L60 106 Z" fill="#E7C8BA" />
          <path d="M59 106 L101 106 L98 128 L62 128 Z" fill="#C6A16E" />
          <circle cx="68" cy="48" r="10" fill="#E87A64" />
          <circle cx="86" cy="46" r="11" fill="#4C762D" />
          <circle cx="96" cy="52" r="8" fill="#90A955" />
        </svg>
      );

    case "masala-chai":
      return (
        <svg viewBox="0 0 160 160" className={className} fill="none">
          <ellipse cx="80" cy="134" rx="44" ry="10" fill="#0D1B0E" fillOpacity="0.22" />
          <path d="M108 76 C126 76, 126 106, 106 106" stroke="#233F21" strokeWidth="8" strokeLinecap="round" />
          <path d="M44 66 L112 66 L104 122 C102 128, 94 132, 78 132 C62 132, 54 128, 52 122 Z" fill="#233F21" />
          <ellipse cx="78" cy="66" rx="34" ry="11" fill="#C88B53" stroke="#FFFDF6" strokeWidth="3" />
          <ellipse cx="78" cy="66" rx="8" ry="4" fill="#4C762D" />
          <path d="M64 46 Q60 36 66 28" stroke="#90A955" strokeWidth="3" strokeLinecap="round" />
          <path d="M84 44 Q80 34 86 26" stroke="#90A955" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}
