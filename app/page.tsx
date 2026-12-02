import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SectionBlend } from "@/components/ui/SectionBlend";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Experience } from "@/components/sections/Experience";
import { Projects } from "@/components/sections/Projects";
import { AgentConsole } from "@/components/sections/AgentConsole";
import { Skills } from "@/components/sections/Skills";
import { Education } from "@/components/sections/Education";
import { Contact } from "@/components/sections/Contact";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <SectionBlend from="dark" to="light" />
        <About />
        <SectionBlend from="light" to="dark" />
        <Experience />
        <SectionBlend from="dark" to="light" />
        <Projects />
        <SectionBlend from="light" to="dark" />
        <AgentConsole />
        <SectionBlend from="dark" to="light" />
        <Skills />
        <SectionBlend from="light" to="dark" />
        <Education />
        <SectionBlend from="dark" to="light" />
        <Contact />
        <SectionBlend from="light" to="dark" />
      </main>
      <Footer />
    </>
  );
}
