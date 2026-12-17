import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AtualizarApp } from "./atualizar-app";

const resposta = (corpo: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => corpo }));

async function voltarParaATela(visivel = true) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visivel ? "visible" : "hidden");
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("AtualizarApp", () => {
  it("recarrega ao voltar para a tela quando há versão nova", async () => {
    const fetch = resposta({ versao: "bbbbbbb" });
    vi.stubGlobal("fetch", fetch);
    const recarregar = vi.fn();
    render(<AtualizarApp versao="aaaaaaa" recarregar={recarregar} />);
    expect(fetch).not.toHaveBeenCalled();
    await voltarParaATela(false);
    expect(fetch).not.toHaveBeenCalled();
    await voltarParaATela();
    expect(fetch).toHaveBeenCalledWith("/versao", { cache: "no-store" });
    expect(recarregar).toHaveBeenCalledOnce();
  });

  it("sem rede na volta para a tela, confere de novo quando a internet volta", async () => {
    const fetch = vi.fn<() => Promise<unknown>>(async () => Promise.reject(new TypeError("Failed to fetch")));
    vi.stubGlobal("fetch", fetch);
    const recarregar = vi.fn();
    render(<AtualizarApp versao="aaaaaaa" recarregar={recarregar} />);
    await voltarParaATela();
    expect(recarregar).not.toHaveBeenCalled();
    fetch.mockResolvedValue({ ok: true, json: async () => ({ versao: "bbbbbbb" }) });
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    expect(recarregar).toHaveBeenCalledOnce();
  });

  it.each([
    ["a versão é a mesma", "aaaaaaa", resposta({ versao: "aaaaaaa" })],
    ["a página é local", "local", resposta({ versao: "bbbbbbb" })],
    ["o servidor responde erro", "aaaaaaa", resposta({ versao: "bbbbbbb" }, false)],
    ["a resposta não tem versão", "aaaaaaa", resposta({})],
    ["não há rede", "aaaaaaa", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch")))],
  ])("não recarrega quando %s", async (_nome, versao, fetch) => {
    vi.stubGlobal("fetch", fetch);
    const recarregar = vi.fn();
    render(<AtualizarApp versao={versao} recarregar={recarregar} />);
    await voltarParaATela();
    expect(fetch).toHaveBeenCalledOnce();
    expect(recarregar).not.toHaveBeenCalled();
  });
});
