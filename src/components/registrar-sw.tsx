"use client";

import { useEffect } from "react";

/**
 * Registra o service worker, que deixa o app instalável no Android e mostra a tela de SEM DADOS
 * quando não há internet (decisão 63). Só em produção: no desenvolvimento ele atrapalha o recarregar.
 */
export function RegistrarSw() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // updateViaCache "none": o navegador sempre busca o sw.js no servidor, nunca no cache HTTP.
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((e: unknown) => {
      // Sem service worker a página funciona igual. Só o botão de instalar do Android deixa de abrir direto.
      console.warn("Service worker não registrado:", e instanceof Error ? e.message : e);
    });
  }, []);
  return null;
}
