import type { MetadataRoute } from "next";

/** Faz parte do endereço dos ícones: o app já instalado só troca o ícone quando o endereço muda. */
const VERSAO_ICONES = 2;

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vagas SENAI Blumenau",
    short_name: "Vagas SENAI",
    description: "Vagas livres nos estacionamentos dos blocos A, C e H do SENAI Blumenau.",
    start_url: "/",
    display: "standalone",
    lang: "pt-BR",
    background_color: "#0f1419",
    theme_color: "#0f1419",
    icons: [
      { src: `/icones/icone-192.png?v=${VERSAO_ICONES}`, sizes: "192x192", type: "image/png" },
      { src: `/icones/icone-512.png?v=${VERSAO_ICONES}`, sizes: "512x512", type: "image/png" },
      { src: `/icones/icone-512-maskable.png?v=${VERSAO_ICONES}`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
