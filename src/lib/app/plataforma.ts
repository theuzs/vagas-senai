export type Plataforma = "instalado" | "iphone" | "android" | "computador";

/**
 * Em que aparelho a página está aberta, para oferecer a instalação do jeito certo (decisão 63).
 * O iPad se apresenta como Mac, e o tablet Android grande, como computador com Linux: nos dois
 * casos só a tela de toque mostra o que o aparelho é.
 */
export function plataformaDe(a: { userAgent: string; pontosDeToque: number; instalado: boolean }): Plataforma {
  if (a.instalado) return "instalado";
  const toque = a.pontosDeToque > 1;
  if (/iPhone|iPad|iPod/.test(a.userAgent) || (toque && /Macintosh/.test(a.userAgent))) return "iphone";
  if (/Android/.test(a.userAgent) || (toque && /X11; Linux/.test(a.userAgent))) return "android";
  return "computador";
}

/** O app aberto pelo ícone roda sem a barra do navegador. O iPhone antigo só responde por `navigator.standalone`. */
export function abertoPeloIcone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}
