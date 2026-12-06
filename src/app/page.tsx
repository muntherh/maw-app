import Coverage from "@/components/landing/Coverage";
import Estimate from "@/components/landing/Estimate";
import Hero from "@/components/landing/Hero";
import Navbar from "@/components/landing/Navbar";
import NativeEntry from "@/components/NativeEntry";
import { FinalCTA, Footer, ForProviders, How, Services, Why } from "@/components/landing/Sections";

// قصة واحدة متصلة: الشبكة (البطل) ← ما تطلبه (الخدمات) ← كيف (الخطوات) ← أين (خريطة عُمان) ← بكم (حاسبة التكلفة)
// ← لماذا (n×m ← n+m) ← للمزودين ← الالتقاء (الخاتمة)
export default function Home() {
  return (
    <>
      <NativeEntry />
      <Navbar />
      <main id="main">
        <Hero />
        <Services />
        <How />
        <Coverage />
        <Estimate />
        <Why />
        <ForProviders />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
