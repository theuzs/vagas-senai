/**
 * O convite de instalação do Chrome e do Edge (`beforeinstallprompt`), guardado para o botão
 * "Instalar o app" (decisão 63). O navegador manda o convite uma vez por carregamento da página, e
 * ele só serve para uma tentativa, aceita ou recusada.
 */

/** O evento não faz parte dos tipos do TypeScript. */
export interface ConviteDeInstalacao extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "aceita" é o toque em Instalar; "concluida" é o navegador avisando que o ícone já existe. */
export type Instalacao = "nenhuma" | "aceita" | "concluida";

let convite: ConviteDeInstalacao | null = null;
let instalacao: Instalacao = "nenhuma";
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    // O navegador deixa de mostrar a faixa dele, porque a página tem o próprio botão.
    e.preventDefault();
    convite = e as ConviteDeInstalacao;
    avisar();
  });
  // Vale também para quem instalou pelo menu do navegador.
  window.addEventListener("appinstalled", () => marcarInstalacao("concluida"));
}

export function assinarConvite(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export const conviteAtual = () => convite;
export const instalacaoAtual = () => instalacao;

/** Gasta o convite e guarda em que ponto a instalação ficou. */
export function marcarInstalacao(situacao: Instalacao): void {
  convite = null;
  // O aviso de "concluida" pode chegar antes da resposta do toque, e vale mais que ela.
  if (instalacao !== "concluida") instalacao = situacao;
  avisar();
}
