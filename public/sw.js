/*
 * Service worker do app instalado (decisão 63).
 *
 * Nenhum dado de vaga entra em cache aqui. O Chrome do Android só oferece o botão "Instalar o app"
 * quando existe um service worker que responde às navegações, e este só repassa a navegação para a
 * rede. A única coisa guardada no aparelho é a tela de SEM DADOS, para quando não há internet.
 *
 * Mudou o offline.html? Troque o número em CACHE, senão os aparelhos continuam com a tela antiga.
 */
const CACHE = "vagas-offline-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" }))));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith("vagas-offline-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  // Só a abertura de páginas passa por aqui. Arquivos, Supabase e Realtime vão direto para a rede.
  if (evento.request.mode !== "navigate") return;
  evento.respondWith(fetch(evento.request).catch(() => caches.match(OFFLINE).then((r) => r ?? Response.error())));
});
