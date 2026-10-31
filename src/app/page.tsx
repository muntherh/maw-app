import Hero from "@/components/landing/Hero";
import Navbar from "@/components/landing/Navbar";
import { FinalCTA, Footer, ForProviders, How, Services, Why } from "@/components/landing/Sections";

// قصة واحدة متصلة: الشبكة (البطل) ← ما تطلبه (الخدمات) ← كيف (الخطوات) ← لماذا (n×m ← n+m) ← للمزودين ← الالتقاء (الخاتمة)
export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <Services />
        <How />
        <Why />
        <ForProviders />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
