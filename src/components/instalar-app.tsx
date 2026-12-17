"use client";

import { useState, useSyncExternalStore } from "react";
import { assinarConvite, conviteAtual, instalacaoAtual, marcarInstalacao, type Instalacao } from "@/lib/app/convite";
import { abertoPeloIcone, plataformaDe, type Plataforma } from "@/lib/app/plataforma";

const semAssinatura = () => () => {};

/** O aparelho não muda com a página aberta. O retorno é texto, então pode ser lido a cada pintura. */
const lerPlataforma = (): Plataforma => plataformaDe({ userAgent: navigator.userAgent, pontosDeToque: navigator.maxTouchPoints ?? 0, instalado: abertoPeloIcone() });

/**
 * Cartão "Usar como app no celular" (decisão 63). No Android e no computador o botão abre a
 * instalação do navegador. No iPhone o site não pode instalar sozinho, e o cartão mostra o passo a
 * passo. Dentro do app instalado o cartão não aparece.
 */
export function InstalarApp() {
  const convite = useSyncExternalStore(assinarConvite, conviteAtual, () => null);
  const instalacao = useSyncExternalStore<Instalacao>(assinarConvite, instalacaoAtual, () => "nenhuma");
  // No servidor e na primeira pintura o aparelho é desconhecido.
  const plataforma = useSyncExternalStore(semAssinatura, lerPlataforma, () => null);
  const [pedirPeloMenu, setPedirPeloMenu] = useState(false);
  const [abrindo, setAbrindo] = useState(false);

  if (plataforma === null || plataforma === "instalado") return null;
  // No computador o cartão só serve quando o navegador sabe instalar.
  if (plataforma === "computador" && !convite && instalacao === "nenhuma" && !pedirPeloMenu) return null;

  async function instalar() {
    if (!convite) {
      // O Chrome demora um pouco para liberar o convite na primeira visita, e outros navegadores nem o têm.
      setPedirPeloMenu(true);
      return;
    }
    setPedirPeloMenu(false);
    // O convite só aceita uma chamada: o botão fica parado até a pessoa responder à janela do navegador.
    setAbrindo(true);
    try {
      await convite.prompt();
      const { outcome } = await convite.userChoice;
      marcarInstalacao(outcome === "accepted" ? "aceita" : "nenhuma");
    } catch (e) {
      console.warn("O navegador não abriu a instalação:", e instanceof Error ? e.message : e);
      marcarInstalacao("nenhuma");
      setPedirPeloMenu(true);
    } finally {
      setAbrindo(false);
    }
  }

  return (
    <section aria-labelledby="titulo-instalar" data-testid="instalar-app" className="flex flex-col gap-3 rounded-2xl border border-borda bg-superficie p-4 text-sm">
      <h2 id="titulo-instalar" className="text-lg font-bold">
        {plataforma === "computador" ? "Usar como app no computador" : "Usar como app no celular"}
      </h2>

      {instalacao !== "nenhuma" ? (
        <p role="status">
          {instalacao === "concluida" ? "O app foi instalado. Abra as vagas pelo ícone Vagas SENAI." : "A instalação começou. Quando ela terminar, abra as vagas pelo ícone Vagas SENAI. Se o ícone não aparecer, instale pelo menu do navegador."}
        </p>
      ) : (
        <>
          <p className="text-texto-secundario">
            O app ganha um ícone {plataforma === "computador" ? "no computador" : "na tela inicial"} e abre sem a barra do navegador. Ele se atualiza sozinho.
          </p>
          {plataforma === "iphone" ? (
            <PassosIphone />
          ) : (
            <div>
              <button
                type="button"
                disabled={abrindo}
                onClick={() => void instalar()}
                className="min-h-11 rounded-xl bg-texto px-5 text-base font-bold text-fundo hover:bg-texto-secundario disabled:opacity-60"
              >
                Instalar o app
              </button>
              <div aria-live="polite">{pedirPeloMenu && !convite ? <PassosMenu /> : null}</div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** Nomes dos botões conferidos no manual do iPhone em português (support.apple.com, "Abrir como App da Web"). */
function PassosIphone() {
  return (
    <>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Toque em <IconeCompartilhar /> Compartilhar. Se o botão não estiver na tela, toque antes nos três pontos ao lado do endereço.
        </li>
        <li>Role a lista e toque em Adicionar à Tela de Início.</li>
        <li>Se aparecer a opção Abrir como App da Web, deixe ligada. Depois toque em Adicionar.</li>
      </ol>
      <p className="text-texto-secundario">Se Adicionar à Tela de Início não estiver na lista, abra este endereço no Safari.</p>
    </>
  );
}

function PassosMenu() {
  return (
    <div className="mt-3 flex flex-col gap-2">
      <p>Instale pelo menu do navegador:</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Abra o menu (os três pontos ou os três riscos).</li>
        <li>Toque em Instalar app ou em Adicionar à tela inicial.</li>
      </ol>
      <p className="text-texto-secundario">Se o ícone Vagas SENAI já existe neste aparelho, abra por ele. Se o menu não tiver a opção de instalar, abra este endereço no Chrome.</p>
    </div>
  );
}

/** O mesmo desenho do botão do Safari: quadrado com a seta para cima. */
function IconeCompartilhar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="inline h-5 w-5 align-text-bottom">
      <path d="M8 9H6v12h12V9h-2" />
      <path d="M12 15V3M8.5 6.5 12 3l3.5 3.5" />
    </svg>
  );
}
