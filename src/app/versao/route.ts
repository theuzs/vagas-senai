import { VERSAO_APP } from "@/lib/app/versao";

/** Arquivo gerado no build: a versão muda só quando há publicação nova, e nada roda no servidor. */
export const dynamic = "force-static";

/** Versão publicada, para o app que ficou aberto saber que existe uma mais nova (decisão 63). */
export function GET() {
  return Response.json({ versao: VERSAO_APP });
}
