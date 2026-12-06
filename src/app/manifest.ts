import type { MetadataRoute } from "next";

// يُصدَّر كملف ثابت (manifest.webmanifest): يسمح بتثبيت الموقع على الشاشة الرئيسية كتطبيق ويب.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "مَورِد | MAWRID",
    short_name: "مَورِد",
    description: "موظفون مؤقتون، نقل وشحن، ومساحات تخزين في عُمان — من مزودين تُراجع وثائقهم.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#0e2a57",
    categories: ["business", "productivity"],
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
