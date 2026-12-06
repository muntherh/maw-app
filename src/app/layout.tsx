import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Readex_Pro } from "next/font/google";
import Script from "next/script";
import { LANG_BOOT_SCRIPT } from "@/context/LanguageContext";
import Providers from "@/components/Providers";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// خط العناوين: هندسي مستوحى من الكوفي — يتناغم مع زوايا الشعار السداسي في العربية والإنجليزية
const readex = Readex_Pro({
  variable: "--font-readex",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mawrid-xi.vercel.app"),
  title: { default: "مَورِد | MAWRID — موارد أعمالك، وقت ما تحتاجها", template: "%s · مَورِد MAWRID" },
  description:
    "مَورِد منصة تربط الشركات في عُمان بالموارد التشغيلية وقت الحاجة: موظفون مؤقتون، شحن ونقل، ومساحات تخزين — من مزودين يراجع المنصة وثائقهم.",
  icons: { icon: "/brand/favicon-64.png", apple: "/brand/icon-180.png" },
  // عند إضافة الموقع للشاشة الرئيسية في iPhone يفتح بملء الشاشة كتطبيق
  appleWebApp: { capable: true, title: "مَورِد", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    title: "مَورِد | MAWRID — 3PL Solutions",
    description: "موظفون، شحن، وتخزين — من مزودين معتمدين وقت ما تحتاجهم.",
    locale: "ar_OM",
    alternateLocale: ["en_US"],
    type: "website",
    images: ["/brand/logo-horizontal.png"],
  },
};

export const viewport: Viewport = { themeColor: "#0e2a57", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={`${plex.variable} ${readex.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-canvas font-sans text-ink">
        <Script id="mawrid-lang-boot" strategy="beforeInteractive">
          {LANG_BOOT_SCRIPT}
        </Script>
        <a
          href="#main"
          className="fixed top-3 start-3 z-[100] -translate-y-20 rounded-xl bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white transition-transform focus-visible:translate-y-0"
        >
          تخطَّ إلى المحتوى · Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
