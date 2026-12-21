import { describe, expect, it } from "vitest"

import { avaliarSaudeDaColeta } from "./saude-coleta-mercado"

describe("avaliarSaudeDaColeta", () => {
  it("aceita coleta completa com ofertas", () => {
    expect(avaliarSaudeDaColeta({
      ofertasGravadas: 120,
      urlsProcessadas: 130,
      falhasDeParser: 2,
      quantidadeAnterior: 150,
    })).toEqual({ ok: true })
  })

  it("falha quando não encontrou URL, grade vazia ou nenhuma oferta", () => {
    expect(avaliarSaudeDaColeta({
      ofertasGravadas: 0,
      urlsProcessadas: 0,
      falhasDeParser: 0,
      quantidadeAnterior: null,
    })).toMatchObject({ ok: false, motivo: expect.stringMatching(/URL/) })

    expect(avaliarSaudeDaColeta({
      ofertasGravadas: 0,
      urlsProcessadas: 10,
      falhasDeParser: 0,
      quantidadeAnterior: null,
    })).toMatchObject({ ok: false, motivo: expect.stringMatching(/Nenhuma oferta/) })
  })

  it("falha com muitas páginas sem nome/preço reconhecível", () => {
    expect(avaliarSaudeDaColeta({
      ofertasGravadas: 2,
      urlsProcessadas: 10,
      falhasDeParser: 5,
      quantidadeAnterior: 2,
    })).toMatchObject({ ok: false, motivo: expect.stringMatching(/layout/) })
  })

  it("falha em queda brusca frente à coleta anterior", () => {
    expect(avaliarSaudeDaColeta({
      ofertasGravadas: 20,
      urlsProcessadas: 100,
      falhasDeParser: 0,
      quantidadeAnterior: 120,
    })).toMatchObject({ ok: false, motivo: expect.stringMatching(/Queda brusca/) })
    expect(avaliarSaudeDaColeta({
      ofertasGravadas: 8,
      urlsProcessadas: 10,
      falhasDeParser: 0,
      quantidadeAnterior: 10,
    })).toEqual({ ok: true })
  })
})
