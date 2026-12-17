import { describe, expect, it } from "vitest";
import { plataformaDe } from "./plataforma";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const LINUX = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

describe("plataformaDe", () => {
  it.each([
    ["celular Android", ANDROID, 5, "android"],
    ["tablet Android que pede o site de computador", LINUX, 5, "android"],
    ["iPhone", IPHONE, 5, "iphone"],
    ["iPad, que se apresenta como Mac", MAC, 5, "iphone"],
    ["Mac", MAC, 0, "computador"],
    ["Linux sem toque", LINUX, 0, "computador"],
    ["notebook Windows com tela de toque", WINDOWS, 10, "computador"],
  ])("%s", (_nome, userAgent, pontosDeToque, esperado) => {
    expect(plataformaDe({ userAgent, pontosDeToque, instalado: false })).toBe(esperado);
  });

  it("aberto pelo ícone, o aparelho não importa", () => {
    for (const userAgent of [ANDROID, IPHONE, WINDOWS]) expect(plataformaDe({ userAgent, pontosDeToque: 5, instalado: true })).toBe("instalado");
  });
});
