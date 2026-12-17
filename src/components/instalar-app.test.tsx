import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

/** O convite vive no módulo, fora do React: cada teste carrega uma cópia nova. */
async function abrirEm(userAgent: string, { peloIcone = false } = {}) {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(userAgent);
  vi.stubGlobal("matchMedia", (consulta: string) => ({ matches: peloIcone && consulta === "(display-mode: standalone)" }));
  const { InstalarApp } = await import("./instalar-app");
  return render(<InstalarApp />);
}

/** O convite que o Chrome manda quando a página pode ser instalada. */
function convidar(escolha: "accepted" | "dismissed", prompt = vi.fn(async () => {})) {
  const evento = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: escolha }) });
  act(() => {
    window.dispatchEvent(evento);
  });
  return { evento, prompt };
}

const botao = () => screen.queryByRole("button", { name: "Instalar o app" });

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("InstalarApp no Android", () => {
  it("com o convite, o botão abre a instalação do navegador e o cartão avisa até o fim", async () => {
    await abrirEm(ANDROID);
    const { evento, prompt } = convidar("accepted");
    expect(evento.defaultPrevented).toBe(true);
    expect(screen.getByRole("heading", { name: "Usar como app no celular" })).toBeInTheDocument();
    fireEvent.click(botao()!);
    expect(await screen.findByText(/A instalação começou/)).toBeInTheDocument();
    expect(prompt).toHaveBeenCalledOnce();
    expect(botao()).toBeNull();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.getByText(/O app foi instalado/)).toBeInTheDocument();
  });

  it("sem o convite, o botão já aparece e mostra o caminho pelo menu", async () => {
    await abrirEm(ANDROID);
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.click(botao()!);
    expect(screen.getByText("Toque em Instalar app ou em Adicionar à tela inicial.")).toBeInTheDocument();
    // O Chrome liberou o convite depois: o passo a passo sai e o botão passa a instalar.
    const { prompt } = convidar("accepted");
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.click(botao()!);
    await waitFor(() => expect(prompt).toHaveBeenCalledOnce());
  });

  it("com a janela de instalação aberta, o segundo toque não faz nada", async () => {
    await abrirEm(ANDROID);
    let responder = () => {};
    const { prompt } = convidar("dismissed", vi.fn(() => new Promise<void>((r) => (responder = r))));
    fireEvent.click(botao()!);
    expect(botao()).toBeDisabled();
    fireEvent.click(botao()!);
    await act(async () => responder());
    expect(prompt).toHaveBeenCalledOnce();
    expect(botao()).toBeEnabled();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("recusado, o botão continua e o próximo toque mostra o menu", async () => {
    await abrirEm(ANDROID);
    const { prompt } = convidar("dismissed");
    fireEvent.click(botao()!);
    await waitFor(() => expect(prompt).toHaveBeenCalledOnce());
    await act(async () => {});
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.click(botao()!);
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(prompt).toHaveBeenCalledOnce();
  });

  it("se o navegador recusar abrir a instalação, o cartão mostra o menu e registra o erro", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    await abrirEm(ANDROID);
    convidar("accepted", vi.fn(async () => Promise.reject(new Error("NotAllowedError"))));
    fireEvent.click(botao()!);
    expect(await screen.findByRole("list")).toBeInTheDocument();
    expect(aviso).toHaveBeenCalledWith("O navegador não abriu a instalação:", "NotAllowedError");
  });

  it("instalado pelo menu do navegador, o cartão também avisa", async () => {
    await abrirEm(ANDROID);
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.getByRole("status")).toHaveTextContent("O app foi instalado.");
  });
});

describe("InstalarApp nos outros aparelhos", () => {
  it("no iPhone mostra o passo a passo, sem botão", async () => {
    await abrirEm(IPHONE);
    expect(screen.getByRole("heading", { name: "Usar como app no celular" })).toBeInTheDocument();
    expect(botao()).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Role a lista e toque em Adicionar à Tela de Início.")).toBeInTheDocument();
  });

  it("no computador só aparece quando o navegador sabe instalar", async () => {
    const { container } = await abrirEm(WINDOWS);
    expect(container).toBeEmptyDOMElement();
    convidar("accepted");
    expect(screen.getByRole("heading", { name: "Usar como app no computador" })).toBeInTheDocument();
    expect(botao()).not.toBeNull();
  });

  it.each([
    ["Android", ANDROID],
    ["iPhone", IPHONE],
  ])("aberto pelo ícone no %s, não aparece", async (_nome, userAgent) => {
    const { container } = await abrirEm(userAgent, { peloIcone: true });
    expect(container).toBeEmptyDOMElement();
  });
});
