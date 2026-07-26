import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vita",
    short_name: "Vita",
    description: "Household health monitoring for blood sugar and blood pressure.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F7F5",
    theme_color: "#8BCF8A",
    orientation: "portrait-primary",
    categories: ["health", "medical", "productivity"],
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Log reading",
        short_name: "Log",
        url: "/member",
        description: "Record a glucose or blood pressure reading",
      },
      {
        name: "Dashboard",
        short_name: "Dashboard",
        url: "/dashboard",
        description: "View household health trends",
      },
    ],
  };
}
