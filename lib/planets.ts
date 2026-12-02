import { projects } from "@/data/projects";
import type { Band } from "@/types";

/** Planet colours: the dark-theme band colours */
const planetColor: Record<Band, string> = {
  vegetation: "#86cf77",
  thermal: "#f2925a",
  radar: "#9db2ff",
  language: "#c9a8ff",
};

/** Short names for the planet labels */
export const shortTitle: Record<string, string> = {
  "agentic-geoai": "Agentic GeoAI",
  "crop-detection": "Crop detection",
  "langgraph-rag": "Document RAG",
  "solar-thermal-risk": "Solar thermal risk",
  ron: "RON",
};

/** Every project as an orbiting planet (hero and Projects section) */
export const projectPlanets = projects.map((p) => ({
  id: p.id,
  title: shortTitle[p.id] ?? p.title,
  color: planetColor[p.band],
}));
