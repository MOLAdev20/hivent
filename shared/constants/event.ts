// shared/constants/event.ts
export const EVENT_CATEGORIES = [
  { value: "music", label: "Musik & Konser" },
  { value: "seminar", label: "Seminar & Workshop" },
  { value: "sports", label: "Olahraga & Lari" },
  { value: "festival", label: "Festival & Bazar" },
  { value: "exhibition", label: "Pameran & Expo" },
  { value: "arts", label: "Seni & Pertunjukan" },
  { value: "community", label: "Komunitas & Networking" },
  { value: "esports", label: "Game & Esports" },
  { value: "other", label: "Lainnya" },
] as const;

// Otomatis membentuk type: "music" | "seminar" | "sports" | ...
export type EventCategory = (typeof EVENT_CATEGORIES)[number]["value"];
