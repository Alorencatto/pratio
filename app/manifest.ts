import type { MetadataRoute } from "next"

/**
 * PWA manifest (Onda 4, RF-PWA).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pratio",
    short_name: "Pratio",
    description: "Gestão para produtores independentes de alimentos",
    start_url: "/",
    display: "standalone",
    background_color: "#EFF1F0",
    theme_color: "#1E6E4D",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  }
}
