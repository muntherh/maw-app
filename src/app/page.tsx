import Hero from "@/components/landing/Hero";
import Navbar from "@/components/landing/Navbar";
import { CTA, Footer, ForProviders, How, Platform, Services, Why } from "@/components/landing/Sections";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Why />
        <Services />
        <How />
        <ForProviders />
        <Platform />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
