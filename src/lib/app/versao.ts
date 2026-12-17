/** Versão gravada no build pelo `next.config.ts`: sete caracteres do commit, ou "local" fora da Vercel. */
export const VERSAO_APP = process.env.NEXT_PUBLIC_VERSAO ?? "local";

/** Só há versão nova quando o servidor responde uma versão publicada diferente da que está aberta. */
export function haVersaoNova(aberta: string, doServidor: unknown): boolean {
  if (typeof doServidor !== "string" || doServidor === "") return false;
  if (aberta === "local" || doServidor === "local") return false;
  return doServidor !== aberta;
}
