import { describe, expect, it } from "vitest"

import {
  ajustarQuantidadeNoFoco,
  hrefVoltarDaProducaoFoco,
  urlDoModoFoco,
} from "./producao-foco"

describe("producao-foco", () => {
  it("monta a URL do modo foco para um dia", () => {
    expect(urlDoModoFoco({ data: "2026-12-08", incluirPendentes: false })).toBe(
      "/producao/foco?data=2026-12-08&incluirPendentes=false",
    )
    expect(urlDoModoFoco({ data: "2026-12-08", incluirPendentes: true })).toBe(
      "/producao/foco?data=2026-12-08&incluirPendentes=true",
    )
  })

  it("volta à Produção no mesmo dia", () => {
    expect(hrefVoltarDaProducaoFoco({ data: "2026-12-08", incluirPendentes: true })).toBe(
      "/producao?de=2026-12-08&ate=2026-12-08&incluirPendentes=true",
    )
  })

  it("ajusta a quantidade entre 0 e o planejado", () => {
    expect(ajustarQuantidadeNoFoco({ atual: 2, planejada: 5, delta: 1 })).toBe(3)
    expect(ajustarQuantidadeNoFoco({ atual: 0, planejada: 5, delta: -1 })).toBe(0)
    expect(ajustarQuantidadeNoFoco({ atual: 5, planejada: 5, delta: 1 })).toBe(5)
    expect(ajustarQuantidadeNoFoco({ atual: 2, planejada: 5, delta: 99 })).toBe(5)
  })

  it("marcar como pronto preenche o planejado", () => {
    expect(ajustarQuantidadeNoFoco({ atual: 1, planejada: 4, delta: "pronto" })).toBe(4)
  })
})
