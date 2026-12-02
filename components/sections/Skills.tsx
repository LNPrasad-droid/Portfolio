import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillGraph } from "@/components/sections/SkillGraph";

/** The stack as a neural graph: every skill wired to where it was used. */
export function Skills() {
  return (
    <section data-theme="light" id="skills" className="relative py-24 sm:py-28" aria-labelledby="skills-title">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading
          id="skills-title"
          title="Stack"
          description="Only tools I have shipped code with, wired to the projects and roles they powered. Choose any node to trace its connections."
        />
        <SkillGraph />
      </div>
    </section>
  );
}
