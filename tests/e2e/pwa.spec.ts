import { expect, test, type Route } from "@playwright/test";
import { linha, supabaseFalso } from "./supabase-falso";

const agoraIso = () => new Date().toISOString();

test("manifest responde com nome, modo standalone, orientação livre e ícones que existem", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBeTruthy();

  const resposta = await request.get(href!);
  expect(resposta.ok()).toBe(true);
  const manifest = await resposta.json();
  expect(manifest.id).toBe("/");
  expect(manifest.name).toBe("Vagas SENAI Blumenau");
  expect(manifest.short_name).toBe("Vagas SENAI");
  expect(manifest.display).toBe("standalone");
  expect(manifest.orientation).toBeUndefined();
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes).sort()).toEqual(["192x192", "512x512", "512x512"]);
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);

  for (const icone of manifest.icons as { src: string }[]) {
    const r = await request.get(icone.src);
    expect(r.ok(), icone.src).toBe(true);
    expect(r.headers()["content-type"]).toContain("image/png");
  }

  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  expect(apple).toBeTruthy();
  const png = await (await request.get(apple!)).body();
  // PNG de 180 px sem transparência: o primeiro pixel tem alfa 255 (conferido pelo tipo de cor do IHDR: 2 = RGB, 6 = RGBA)
  expect(png.readUInt8(25)).toBe(2);

  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "Vagas SENAI");
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute("content", "black");
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
});

test("favicon, Open Graph e títulos", async ({ page, request }) => {
  await page.goto("/");
  const icon = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute("href");
  expect(icon).toBeTruthy();
  const r = await request.get(icon!);
  expect(r.ok()).toBe(true);
  expect(r.headers()["content-type"]).toContain("image/svg+xml");

  // Navegador antigo e atalho do Windows pedem o .ico: 16, 32 e 48 px no mesmo arquivo.
  const ico = await request.get("/favicon.ico");
  expect(ico.ok()).toBe(true);
  const bytes = await ico.body();
  expect([0, 1, 2].map((i) => bytes.readUInt8(6 + 16 * i))).toEqual([16, 32, 48]);

  const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(og).toMatch(/^https:\/\/vagas\.rubysistemas\.com\.br\//);
  const caminho = new URL(og!).pathname + new URL(og!).search;
  const imagem = await request.get(caminho);
  expect(imagem.ok()).toBe(true);
  expect(imagem.headers()["content-type"]).toContain("image/png");
  expect((await imagem.body()).length).toBeLessThan(300_000);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "pt_BR");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Vagas SENAI Blumenau");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  await page.goto("/guarita");
  expect(await page.title()).toBe("Guarita · Vagas SENAI Blumenau");
  await expect(page.getByTestId("marca")).toHaveCount(1);
  await page.goto("/qr");
  expect(await page.title()).toBe("Folha do QR code · Vagas SENAI Blumenau");
});

test("tema claro do sistema é ignorado e a fonte é a do sistema", async ({ browser, request }) => {
  const contexto = await browser.newContext({ colorScheme: "light", viewport: { width: 360, height: 740 } });
  const page = await contexto.newPage();
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(15, 20, 25)");
  const html = await (await request.get("/")).text();
  expect(html).not.toMatch(/<link[^>]+rel="preload"[^>]+as="font"/);
  expect(html).toMatch(/<link[^>]+rel="preconnect"[^>]+supabase\.co/);
  await contexto.close();
});

test("em paisagem no celular o primeiro cartão aparece sem rolar", async ({ browser }) => {
  for (const vp of [
    { width: 740, height: 360 },
    { width: 844, height: 390 },
  ]) {
    const contexto = await browser.newContext({ viewport: vp });
    const page = await contexto.newPage();
    await supabaseFalso(page, { bolsoes: [linha("A", "Bloco A", 1, "0000", agoraIso())], agora: agoraIso });
    await page.goto("/");
    await expect(page.getByTestId("cartao-A")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vp.width);
    await contexto.close();
  }
});

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";

test("no Android o cartão abre a instalação do navegador; sem o convite, mostra o menu", async ({ page }) => {
  await supabaseFalso(page, { bolsoes: [linha("A", "Bloco A", 1, "0000", agoraIso())], agora: agoraIso });
  await page.goto("/");
  const cartao = page.getByTestId("instalar-app");
  await expect(cartao.getByRole("heading", { name: "Usar como app no celular" })).toBeVisible();
  // As vagas vêm primeiro: o cartão fica abaixo da última seção.
  const secao = (await page.getByTestId("secao-A").boundingBox())!;
  expect((await cartao.boundingBox())!.y).toBeGreaterThan(secao.y + secao.height);

  const botao = cartao.getByRole("button", { name: "Instalar o app" });
  await botao.click();
  await expect(cartao).toContainText("Toque em Instalar app ou em Adicionar à tela inicial.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  // O convite de verdade não chega numa janela anônima; este faz o papel dele.
  await page.evaluate(() => {
    const evento = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(evento, { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "accepted" }) });
    window.dispatchEvent(evento);
  });
  await expect(cartao).not.toContainText("Toque em Instalar app");
  await botao.click();
  await expect(cartao).toContainText("A instalação começou.");
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(cartao).toContainText("O app foi instalado.");
  await expect(botao).toHaveCount(0);
});

test("no iPhone o cartão mostra o passo a passo e some dentro do app instalado", async ({ browser }) => {
  const contexto = await browser.newContext({ userAgent: IPHONE, viewport: { width: 375, height: 667 } });
  const page = await contexto.newPage();
  await supabaseFalso(page, { bolsoes: [linha("A", "Bloco A", 1, "0000", agoraIso())], agora: agoraIso });
  await page.goto("/");
  const cartao = page.getByTestId("instalar-app");
  await expect(cartao.getByRole("listitem")).toHaveCount(3);
  await expect(cartao).toContainText("Adicionar à Tela de Início");
  await expect(cartao.getByRole("button")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await page.reload();
  await expect(page.getByTestId("cartao-A")).toHaveAttribute("data-situacao", "livre");
  await expect(cartao).toHaveCount(0);
  await contexto.close();
});

test("a versão publicada responde em /versao e o cartão não aparece na guarita", async ({ page, request }) => {
  const resposta = await request.get("/versao");
  expect(resposta.ok()).toBe(true);
  expect((await resposta.json()).versao).toMatch(/^([0-9a-f]{7}|local)$/);
  await page.goto("/guarita");
  await expect(page.getByTestId("marca")).toHaveCount(1);
  await expect(page.getByTestId("instalar-app")).toHaveCount(0);
});

test("sem internet, o app instalado abre em SEM DADOS e volta sozinho com a rede", async ({ browser }) => {
  test.skip(!process.env.E2E_BASE_URL, "O service worker só é registrado no build de produção.");
  const contexto = await browser.newContext({ serviceWorkers: "allow", viewport: { width: 360, height: 740 } });
  const page = await contexto.newPage();
  await supabaseFalso(page, { bolsoes: [linha("A", "Bloco A", 1, "0000", agoraIso())], agora: agoraIso });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  // O aparelho guarda só a tela sem internet: nenhuma página, arquivo ou resposta do Supabase.
  const guardados = await page.evaluate(async () => {
    const nomes = await caches.keys();
    const listas = await Promise.all(nomes.map(async (n) => (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname)));
    return listas.flat();
  });
  expect(guardados).toEqual(["/offline.html"]);

  await contexto.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "SEM DADOS" })).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(/\d/);
  expect((await page.getByRole("button", { name: "Tentar de novo" }).boundingBox())!.height).toBeGreaterThanOrEqual(44);

  // A rede volta com o servidor em erro: a tela continua tentando, sem cair na página de erro.
  const comErro = async (rota: Route) => rota.fulfill({ status: 502, body: "" });
  await contexto.route("**/", comErro);
  await contexto.setOffline(false);
  await page.waitForTimeout(1_000);
  await expect(page.getByRole("heading", { name: "SEM DADOS" })).toBeVisible();
  await contexto.unroute("**/", comErro);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByTestId("cartao-A")).toHaveAttribute("data-situacao", "livre", { timeout: 25_000 });
  await contexto.close();
});

test("os chunks até o primeiro número não trazem as mensagens do zod em outros idiomas", async ({ page }) => {
  const corpos: string[] = [];
  page.on("response", async (r) => {
    if (r.url().includes("/_next/static/") && r.url().endsWith(".js")) corpos.push(await r.text());
  });
  await supabaseFalso(page, { bolsoes: [linha("A", "Bloco A", 1, "0000", agoraIso())], agora: agoraIso });
  await page.goto("/");
  await expect(page.getByTestId("cartao-A")).toHaveAttribute("data-situacao", "livre");
  // Só o que chegou até o primeiro número conta; o supabase-js vem depois.
  const ateAqui = corpos.length;
  await page.waitForTimeout(1000);
  const total = corpos.slice(0, ateAqui).reduce((s, c) => s + c.length, 0);
  expect(corpos.some((c) => c.includes("Nieprawidłow") || c.includes("无效"))).toBe(false);
  // No localhost os chunks seguintes chegam quase juntos; o limite cobre o total até aqui.
  expect(total).toBeLessThan(900_000);
});
