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

/**
 * Black for the sections people look at and play with, white for the ones
 * they read, grouped in pairs so the page changes colour only four times:
 * landing | about + experience | projects + agent demo | stack + education | contact + footer
 */
export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <SectionBlend from="dark" to="light" />
        <About />
        <Experience />
        <SectionBlend from="light" to="dark" />
        <Projects />
        <AgentConsole />
        <SectionBlend from="dark" to="light" />
        <Skills />
        <Education />
        <SectionBlend from="light" to="dark" />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
