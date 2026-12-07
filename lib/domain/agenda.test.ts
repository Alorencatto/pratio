import { describe, expect, it } from "vitest"

import {
  conferirPedido,
  diaDaSemana,
  intervalosSeSobrepoem,
  motivoParaNaoGerar,
  situacaoDoDia,
  type ConfigAgenda,
  type OcupacaoDoDia,
} from "./agenda"

const config: ConfigAgenda = {
  timezone: "America/Sao_Paulo",
  horarioCorte: null,
  antecedenciaMinimaHoras: 12,
  diasFuncionamento: [1, 2, 3, 4, 5],
  capacidadePedidosDia: 8,
  capacidadeUnidadesDia: 40,
}

const ocupacao = (pedidos: number, unidades: number): OcupacaoDoDia => ({
  pedidos,
  unidades,
  produtos: [],
})

describe("agenda (RF-416)", () => {
  it("marca domingo como fechado quando o dia não funciona", () => {
    expect(diaDaSemana("2026-12-06")).toBe(0)
    expect(situacaoDoDia("2026-12-06", ocupacao(0, 0), config, []).situacao).toBe("FECHADO")
  })

  it("bloqueio vence dia fechado e atravessa a virada do mês", () => {
    const bloqueios = [{ inicio: "2026-12-24" as const, fim: "2027-01-02" as const, motivo: "Férias" }]
    const dia = situacaoDoDia("2026-12-26", ocupacao(1, 2), config, bloqueios)
    expect(dia.situacao).toBe("BLOQUEADO")
    expect(dia.motivoBloqueio).toBe("Férias")
    expect(situacaoDoDia("2027-01-02", ocupacao(0, 0), config, bloqueios).situacao).toBe("BLOQUEADO")
    expect(situacaoDoDia("2027-01-03", ocupacao(0, 0), { ...config, diasFuncionamento: [0, 1, 2, 3, 4, 5, 6] }, bloqueios).situacao).toBe("LIVRE")
  })

  it("quase cheio a partir de 80% e lotado no teto", () => {
    expect(situacaoDoDia("2026-12-07", ocupacao(6, 10), config, []).situacao).toBe("LIVRE")
    expect(situacaoDoDia("2026-12-07", ocupacao(7, 10), config, []).situacao).toBe("QUASE_CHEIO")
    expect(situacaoDoDia("2026-12-07", ocupacao(8, 10), config, []).situacao).toBe("LOTADO")
  })

  it("avisa o 9º pedido, o produto e o dia bloqueado", () => {
    const avisosLotado = conferirPedido({
      data: "2026-12-07",
      ocupacao: ocupacao(8, 10),
      itens: [{ produtoId: "p1", nome: "Bolo", quantidade: 1, capacidadeDiaria: null }],
      config,
      bloqueios: [],
      agora: new Date("2026-12-01T12:00:00Z"),
    })
    expect(avisosLotado.some((aviso) => aviso.code === "DIA_LOTADO")).toBe(true)

    const avisosProduto = conferirPedido({
      data: "2026-12-07",
      ocupacao: { pedidos: 1, unidades: 18, produtos: [{ produtoId: "p1", nome: "Brigadeiro", quantidade: 18, capacidadeDiaria: 20 }] },
      itens: [{ produtoId: "p1", nome: "Brigadeiro", quantidade: 5, capacidadeDiaria: 20 }],
      config: { ...config, capacidadePedidosDia: null, capacidadeUnidadesDia: null },
      bloqueios: [],
      agora: new Date("2026-12-01T12:00:00Z"),
    })
    expect(avisosProduto.some((aviso) => aviso.mensagem.includes("Brigadeiro"))).toBe(true)

    const avisosFerias = conferirPedido({
      data: "2026-12-26",
      ocupacao: ocupacao(0, 0),
      itens: [{ produtoId: "p1", nome: "Bolo", quantidade: 1, capacidadeDiaria: null }],
      config: { ...config, diasFuncionamento: [0, 1, 2, 3, 4, 5, 6] },
      bloqueios: [{ inicio: "2026-12-24", fim: "2027-01-02", motivo: "Férias" }],
      agora: new Date("2026-12-01T12:00:00Z"),
    })
    expect(avisosFerias[0]?.mensagem).toBe("Dia bloqueado: Férias")
  })

  it("recorrência pula dia bloqueado, fechado e teto do dia", () => {
    expect(motivoParaNaoGerar("2026-12-06", ocupacao(0, 0), 2, config, [])).toMatch(/fechado/i)
    expect(motivoParaNaoGerar("2026-12-07", ocupacao(8, 8), 1, config, [])).toMatch(/pedidos/)
    expect(
      motivoParaNaoGerar("2026-12-07", ocupacao(1, 39), 2, config, [{ inicio: "2026-12-07", fim: "2026-12-07", motivo: "Folga" }]),
    ).toMatch(/Folga/)
  })

  it("detecta sobreposição de intervalos", () => {
    expect(intervalosSeSobrepoem("2026-12-24", "2027-01-02", "2027-01-02", "2027-01-05")).toBe(true)
    expect(intervalosSeSobrepoem("2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27")).toBe(false)
  })
})
