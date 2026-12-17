import { describe, expect, it } from "vitest"

import { esquemaGerarListaCompras, esquemaMarcarComprados } from "@/lib/schemas/lista-compras"
import { esquemaAtualizarOrdem, esquemaOrdensDoPeriodo, esquemaPeriodoDeProducao } from "@/lib/schemas/producao"

describe("período de produção RF-502/RF-503", () => {
  it("usa o mesmo dia como fim e não inclui pendentes por padrão", () => {
    expect(esquemaPeriodoDeProducao.parse({ de: "2026-12-10" })).toEqual({ de: "2026-12-10", ate: "2026-12-10", incluirPendentes: false })
  })

  it("aceita a inclusão explícita de pendentes na query string e no corpo", () => {
    expect(esquemaPeriodoDeProducao.parse({ de: "2026-12-10", ate: "2026-12-12", incluirPendentes: "true" }).incluirPendentes).toBe(true)
    expect(esquemaPeriodoDeProducao.parse({ de: "2026-12-10", incluirPendentes: "false" }).incluirPendentes).toBe(false)
    expect(esquemaPeriodoDeProducao.parse({ de: "2026-12-10", incluirPendentes: true }).incluirPendentes).toBe(true)
    expect(esquemaPeriodoDeProducao.safeParse({ de: "2026-12-10", incluirPendentes: "talvez" }).success).toBe(false)
  })

  it("rejeita datas fora do formato, inexistentes, ausentes e intervalo invertido ou longo demais", () => {
    for (const entrada of [
      {},
      { de: "10/12/2026" },
      { de: "2026-02-30" },
      { de: "2026-12-10T00:00:00Z" },
      { de: "2026-12-10", ate: "2026-13-01" },
      { de: "2026-12-12", ate: "2026-12-10" },
      { de: "2026-12-01", ate: "2027-01-01" },
    ]) {
      expect(esquemaPeriodoDeProducao.safeParse(entrada).success, JSON.stringify(entrada)).toBe(false)
    }
    const invertido = esquemaPeriodoDeProducao.safeParse({ de: "2026-12-12", ate: "2026-12-10" })
    expect(invertido.success ? "" : invertido.error.issues[0]?.message).toBe("A data inicial não pode ser posterior à data final.")
    expect(esquemaPeriodoDeProducao.safeParse({ de: "2026-12-01", ate: "2026-12-31" }).success).toBe(true)
  })
})

describe("schema de ordens em lote RF-510", () => {
  it("aceita até 7 dias e rejeita 8", () => {
    expect(esquemaOrdensDoPeriodo.parse({ de: "2026-12-01", ate: "2026-12-07" })).toEqual({
      de: "2026-12-01",
      ate: "2026-12-07",
      incluirPendentes: false,
    })
    expect(esquemaOrdensDoPeriodo.safeParse({ de: "2026-12-01", ate: "2026-12-08" }).success).toBe(false)
  })
})

describe("conclusão da ordem com lote e divergência (#195/#196)", () => {
  it("aceita validade e código por item e só registra divergência quando pedido", () => {
    const base = esquemaAtualizarOrdem.parse({
      concluir: true,
      itens: [{ id: "a", quantidade: 2, validade: "2026-12-18", codigoLote: "OP-20261215-1" }],
    })
    expect(base.registrarDivergencia).toBe(false)
    expect(base.itens[0]).toMatchObject({ validade: "2026-12-18", codigoLote: "OP-20261215-1" })
    expect(esquemaAtualizarOrdem.parse({
      concluir: true, registrarDivergencia: true, itens: [{ id: "a", quantidade: 2 }],
    }).registrarDivergencia).toBe(true)
    expect(esquemaAtualizarOrdem.safeParse({
      concluir: true, itens: [{ id: "a", quantidade: 2, validade: "18/12/2026" }],
    }).success).toBe(false)
  })
})

describe("schemas da lista de compras RF-504", () => {
  it("gera lista abrindo a mais recente por padrão; nova versão é explícita", () => {
    expect(esquemaGerarListaCompras.parse({ de: "2026-12-10" })).toMatchObject({ novaVersao: false, incluirPendentes: false })
    expect(esquemaGerarListaCompras.parse({ de: "2026-12-10", novaVersao: true }).novaVersao).toBe(true)
    expect(esquemaGerarListaCompras.safeParse({ de: "2026-12-10", novaVersao: "sim" }).success).toBe(false)
    expect(esquemaGerarListaCompras.safeParse({ de: "2026-12-12", ate: "2026-12-10" }).success).toBe(false)
  })

  it("a atualização só aceita marcar comprado, nunca quantidades ou custos", () => {
    expect(esquemaMarcarComprados.safeParse({ itens: [{ id: "a", comprado: true }] }).success).toBe(true)
    expect(esquemaMarcarComprados.safeParse({ itens: [] }).success).toBe(false)
    expect(esquemaMarcarComprados.safeParse({ itens: [{ id: "a", comprado: true, custoEstimadoCentavos: 1 }] }).success).toBe(false)
    expect(esquemaMarcarComprados.safeParse({ itens: [{ id: "a", qtdeComprar: 9 }] }).success).toBe(false)
    expect(esquemaMarcarComprados.safeParse({ itens: [{ id: "a", comprado: true }], periodoDe: "2026-12-01" }).success).toBe(false)
  })
})
