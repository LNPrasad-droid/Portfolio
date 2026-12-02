import type { ContactLink, NavItem } from "@/types";

export const profile = {
  fullName: "Lakshmi Narasimha Prasad",
  displayName: "Leo",
  headline: "AI/ML engineer building agents, models and the data pipelines behind them.",
  tagline:
    "I train classifiers on messy real-world data, wire LLMs into multi-step agents and RAG systems, and ship them as APIs people can use. Satellite imagery is one of the data sources I know best.",
  location: "Bengaluru, India",
  availability: "B.E. AIML, 2026. Open to AI/ML engineer, data science and data engineering roles.",
  about: {
    summary:
      "B.E. in Artificial Intelligence & Machine Learning (CGPA 8.4, 2026). At MITCON I train and deploy ML models: gradient boosting, Random Forest and LSTM detectors on multi-temporal satellite features, plus LLM-written reports from model output.",
    goals:
      "I care about honest evaluation as much as model choice: grouped train/test splits, leakage checks, calibrated probabilities, and checking an LLM's numbers against the source table before anyone reads them.",
    interests:
      "Around the models I build the software: agent orchestration, RAG with LangGraph and ChromaDB, FastAPI and Flask services, and React dashboards. Side projects include RON, an NLP companion with layered transformer sentiment models.",
  },
  resumeUrl: "/resume/leo-resume.pdf",
  /**
   * Portrait shown in the hero as an animated monochrome photo
   * (e.g. "/images/portrait.jpg"). Empty = neural point-cloud head.
   */
  portrait: "",
} as const;

export const navItems: NavItem[] = [
  { id: "home", label: "Home", href: "#home" },
  { id: "about", label: "About", href: "#about" },
  { id: "experience", label: "Experience", href: "#experience" },
  { id: "projects", label: "Projects", href: "#projects" },
  { id: "agents", label: "Agent demo", href: "#agents" },
  { id: "skills", label: "Skills", href: "#skills" },
  { id: "education", label: "Education", href: "#education" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export const contactLinks: ContactLink[] = [
  {
    id: "github",
    label: "GitHub",
    value: "github.com/LNPrasad-droid",
    href: "https://github.com/LNPrasad-droid",
    icon: "Github",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    value: "linkedin.com/in/lakshmi-narsimha-prasad",
    href: "https://www.linkedin.com/in/lakshmi-narsimha-prasad-44306827b",
    icon: "Linkedin",
  },
  {
    id: "email",
    label: "Email",
    value: "leo913173@gmail.com",
    href: "mailto:leo913173@gmail.com",
    icon: "Mail",
  },
  {
    id: "phone",
    label: "Phone",
    value: "+91-8618959024",
    href: "tel:+918618959024",
    icon: "Phone",
  },
  {
    id: "resume",
    label: "Resume",
    value: "Download PDF",
    href: "/resume/leo-resume.pdf",
    icon: "FileDown",
  },
];
