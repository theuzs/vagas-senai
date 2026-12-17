"use client";

import { useEffect } from "react";
import { haVersaoNova, VERSAO_APP } from "@/lib/app/versao";

const recarregarPagina = () => window.location.reload();

/**
 * O celular guarda o app na memória e, horas depois, volta para a mesma página sem carregar de novo.
 * Ao voltar para a tela, e quando a internet volta, esta página confere a versão publicada e recarrega se ela mudou (decisão 63).
 * Recarregar não perde nada, porque a página só mostra as vagas. A guarita tem a recarga própria das 17:30.
 */
export function AtualizarApp({ versao = VERSAO_APP, recarregar = recarregarPagina }: { versao?: string; recarregar?: () => void }) {
  useEffect(() => {
    async function conferir() {
      if (document.visibilityState !== "visible") return;
      try {
        const resposta = await fetch("/versao", { cache: "no-store" });
        if (!resposta.ok) return;
        const { versao: publicada } = (await resposta.json()) as { versao?: unknown };
        if (haVersaoNova(versao, publicada)) recarregar();
      } catch {
        // Sem rede não há versão para comparar. A volta da internet confere de novo.
      }
    }
    const aoVoltar = () => void conferir();
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", aoVoltar);
    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", aoVoltar);
    };
  }, [versao, recarregar]);
  return null;
}
