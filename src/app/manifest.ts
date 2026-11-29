import type { MetadataRoute } from "next";

// Lets people install PaidUp on their phone's home screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PaidUp: quotes, invoices and reminders",
    short_name: "PaidUp",
    description: "AI invoice and quote maker for Indian freelancers.",
    start_url: "/app",
    display: "standalone",
    background_color: "#F7F5F0",
    theme_color: "#F7F5F0",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
