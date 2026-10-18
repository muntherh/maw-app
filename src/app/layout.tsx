import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import Script from "next/script";
import { LANG_BOOT_SCRIPT } from "@/context/LanguageContext";
import Providers from "@/components/Providers";
import Toaster from "@/components/ui/Toaster";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mawrid-xi.vercel.app"),
  title: "مَورِد | MAWRID — حلول لوجستية مرنة",
  description:
    "مَورِد منصة توفّر للشركات الموارد التشغيلية واللوجستية وقت الحاجة: موظفين مؤقتين، شحن ونقل، ومساحات تخزين — بدل التوظيف الدائم أو شراء المعدات.",
  icons: { icon: "/brand/favicon-64.png", apple: "/brand/icon-180.png" },
  openGraph: {
    title: "مَورِد | MAWRID — 3PL Solutions",
    description: "موظفين، شحن، وتخزين — من مزودين معتمدين وقت ما تحتاجهم.",
    locale: "ar_OM",
    alternateLocale: ["en_US"],
    type: "website",
    images: ["/brand/logo-horizontal.png"],
  },
};

export const viewport: Viewport = { themeColor: "#0e2a57" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${plex.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full bg-canvas font-sans text-ink">
        <Script id="mawrid-lang-boot" strategy="beforeInteractive">
          {LANG_BOOT_SCRIPT}
        </Script>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
