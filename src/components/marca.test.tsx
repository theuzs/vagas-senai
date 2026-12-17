import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Marca } from "./marca";

it("a marca tem o mesmo desenho do ícone do app", () => {
  const svg = new DOMParser().parseFromString(readFileSync(join(process.cwd(), "public", "icone.svg"), "utf8"), "image/svg+xml");
  const { container } = render(<Marca />);
  const formas = (raiz: ParentNode) => [...raiz.querySelectorAll("path, circle")].map((e) => [e.getAttribute("d") ?? `${e.getAttribute("cx")},${e.getAttribute("cy")},${e.getAttribute("r")}`, e.getAttribute("fill"), e.getAttribute("stroke"), e.getAttribute("stroke-width")]);
  expect(formas(container)).toEqual(formas(svg));
  expect(formas(svg)).toHaveLength(5);
});
