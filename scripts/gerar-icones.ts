/**
 * Gera os ícones do site e do app instalado usando o Chromium do Playwright (já instalado para
 * os testes), sem dependência nativa.
 *
 *   npm run icones
 *
 * public/icone.svg é o desenho do app. public/icone-aba.svg é a versão simplificada para a aba.
 *
 * Saída: public/icones/icone-192.png, icone-512.png, icone-512-maskable.png,
 * src/app/apple-icon.png (180 px, fundo cheio), src/app/icon.svg e src/app/favicon.ico (aba do
 * navegador) e src/app/opengraph-image.png (1200x630, prévia do link no WhatsApp).
 *
 * Mudou o desenho? Aumente o número em VERSAO_ICONES (src/app/manifest.ts) e copie as formas para
 * src/components/marca.tsx.
 */
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser } from "@playwright/test";

const svg = readFileSync(join("public", "icone.svg"), "utf8");
const svgAba = readFileSync(join("public", "icone-aba.svg"), "utf8");

/** Troca um trecho do SVG e para com erro se ele não existir mais no desenho. */
function trocar(texto: string, de: string, para: string): string {
  if (!texto.includes(de)) throw new Error(`public/icone.svg não tem mais: ${de}`);
  return texto.replace(de, para);
}

// O iPhone não aceita transparência no ícone da tela inicial: fundo cheio, sem cantos.
// O próprio sistema arredonda.
const svgApple = trocar(svg, 'rx="112"', 'rx="0"');

// Versão "maskable": o Android recorta um círculo ou outra forma no centro, então o desenho
// fica na zona segura (círculo com 80 % da largura) sobre o fundo cheio.
const svgMaskable = trocar(svgApple, '<g id="desenho">', '<g id="desenho" transform="translate(256 256) scale(0.8) translate(-256 -256)">');

const SAIDAS: { arquivo: string; tamanho: number; svg: string }[] = [
  { arquivo: join("public", "icones", "icone-192.png"), tamanho: 192, svg },
  { arquivo: join("public", "icones", "icone-512.png"), tamanho: 512, svg },
  { arquivo: join("public", "icones", "icone-512-maskable.png"), tamanho: 512, svg: svgMaskable },
  { arquivo: join("src", "app", "apple-icon.png"), tamanho: 180, svg: svgApple },
];

// Prévia do link (Open Graph): sem número e sem as cores de livre e lotado.
const paginaOg = `<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:#0f1419;display:flex;align-items:center;justify-content:center;gap:56px;font-family:system-ui,'Segoe UI',Roboto,sans-serif">
  <div style="width:240px;height:240px">${svg.replace(/width="512" height="512"/, 'width="240" height="240"')}</div>
  <div style="max-width:720px">
    <div style="font-size:72px;font-weight:900;color:#eef3f7;line-height:1.1">Vagas SENAI Blumenau</div>
    <div style="font-size:34px;color:#9fb0bf;margin-top:20px;line-height:1.3">Vagas livres nos blocos A, C e H, contadas por um sensor em cada vaga.</div>
  </div>
</body></html>`;

async function png(navegador: Browser, desenho: string, tamanho: number): Promise<Buffer> {
  const pagina = await navegador.newPage({ viewport: { width: tamanho, height: tamanho }, deviceScaleFactor: 1 });
  const ajustado = desenho.replace(/width="512" height="512"/, `width="${tamanho}" height="${tamanho}" style="display:block"`);
  await pagina.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${ajustado}</body></html>`);
  const imagem = await pagina.screenshot({ omitBackground: true, type: "png" });
  await pagina.close();
  return imagem;
}

/** Junta PNGs num .ico: cabeçalho de 6 bytes, uma entrada de 16 bytes por tamanho e as imagens. */
function ico(imagens: { tamanho: number; png: Buffer }[]): Buffer {
  const cabecalho = Buffer.alloc(6 + 16 * imagens.length);
  cabecalho.writeUInt16LE(1, 2);
  cabecalho.writeUInt16LE(imagens.length, 4);
  let inicio = cabecalho.length;
  imagens.forEach(({ tamanho, png: dados }, i) => {
    const e = 6 + 16 * i;
    cabecalho.writeUInt8(tamanho, e);
    cabecalho.writeUInt8(tamanho, e + 1);
    cabecalho.writeUInt16LE(1, e + 4);
    cabecalho.writeUInt16LE(32, e + 6);
    cabecalho.writeUInt32LE(dados.length, e + 8);
    cabecalho.writeUInt32LE(inicio, e + 12);
    inicio += dados.length;
  });
  return Buffer.concat([cabecalho, ...imagens.map((i) => i.png)]);
}

async function main() {
  mkdirSync(join("public", "icones"), { recursive: true });
  const navegador = await chromium.launch();
  try {
    for (const s of SAIDAS) {
      writeFileSync(s.arquivo, await png(navegador, s.svg, s.tamanho));
      console.log("gerado", s.arquivo);
    }
    const arquivoIco = join("src", "app", "favicon.ico");
    const tamanhos = [16, 32, 48];
    writeFileSync(arquivoIco, ico(await Promise.all(tamanhos.map(async (tamanho) => ({ tamanho, png: await png(navegador, svgAba, tamanho) })))));
    console.log("gerado", arquivoIco, tamanhos.join(", "), "px");

    const og = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await og.setContent(paginaOg);
    const arquivoOg = join("src", "app", "opengraph-image.png");
    await og.screenshot({ path: arquivoOg, type: "png" });
    await og.close();
    const kb = Math.round(statSync(arquivoOg).size / 1024);
    if (kb > 300) throw new Error(`${arquivoOg} tem ${kb} KB; o limite é 300 KB`);
    console.log("gerado", arquivoOg, `${kb} KB`);
  } finally {
    await navegador.close();
  }
  copyFileSync(join("public", "icone-aba.svg"), join("src", "app", "icon.svg"));
  console.log("copiado src/app/icon.svg");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
