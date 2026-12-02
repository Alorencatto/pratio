import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import {
  buscarReferenciasNutricionais,
  importarLoteNutricional,
  vincularAlimentoReferenciaAoInsumo,
} from "@/lib/services/plataforma/importacao-nutricional"
import { loteNutricionalSintetico } from "@/tests/fixtures/importacao-nutricional"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("importação e busca de referências nutricionais", () => {
  let tenantId: string
  let insumoId: string

  beforeAll(limparBanco)

  beforeEach(async () => {
    await limparBanco()
    tenantId = (await criarTenantDeTeste("Importação")).tenant.id
    const insumo = await prisma.insumo.create({
      data: {
        tenantId,
        nome: "Insumo sintético",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 100,
        custoPorUnidadeBaseCentavos: 0.1,
      },
    })
    insumoId = insumo.id
  })

  afterAll(() => prisma.$disconnect())

  it("reimporta o mesmo checksum sem duplicar fonte, referência ou nutrientes", async () => {
    const primeira = await importarLoteNutricional(loteNutricionalSintetico, {
      checksumCalculado: loteNutricionalSintetico.fonte.checksum,
    })
    const segunda = await importarLoteNutricional(loteNutricionalSintetico, {
      checksumCalculado: loteNutricionalSintetico.fonte.checksum,
    })

    expect(segunda.fonteId).toBe(primeira.fonteId)
    expect(segunda.alimentoIds).toEqual(primeira.alimentoIds)
    expect(await prisma.fonteNutricional.count()).toBe(1)
    expect(await prisma.alimentoReferencia.count()).toBe(1)
    expect(await prisma.alimentoReferenciaNutriente.count()).toBe(3)
  })

  it("expõe versão, base, unidade e faltantes sem transformar desconhecido em zero", async () => {
    const importado = await importarLoteNutricional(loteNutricionalSintetico, {
      checksumCalculado: loteNutricionalSintetico.fonte.checksum,
    })
    const referencias = await buscarReferenciasNutricionais(tenantId, "sintético")
    const referencia = referencias.find((item) => item.id === importado.alimentoIds[0])

    expect(referencia).toMatchObject({
      fonte: { codigo: "SINTETICA", versao: "2026-01" },
      baseNutricional: "CRU",
      nutrientes: expect.arrayContaining([
        expect.objectContaining({ chave: "calorias", valor: "100.000", estado: "CONHECIDO", unidade: "KCAL" }),
        expect.objectContaining({ chave: "sodio", valor: null, estado: "DESCONHECIDO", unidade: "MG" }),
      ]),
    })
    expect(referencia?.faltantes).toEqual(["sodio"])
  })

  it("vincula referência global ao insumo dentro do tenant da sessão", async () => {
    const importado = await importarLoteNutricional(loteNutricionalSintetico, {
      checksumCalculado: loteNutricionalSintetico.fonte.checksum,
    })

    await vincularAlimentoReferenciaAoInsumo(tenantId, insumoId, importado.alimentoIds[0] as string)
    expect((await prisma.insumo.findUnique({ where: { id: insumoId } }))?.alimentoReferenciaId).toBe(importado.alimentoIds[0])
  })

  it("classifica vitamina e mineral no catálogo sem alterar unidade da fonte", async () => {
    const lote = {
      ...loteNutricionalSintetico,
      fonte: { ...loteNutricionalSintetico.fonte, codigo: "SINTETICA_MICROS" },
      alimentos: [{ ...loteNutricionalSintetico.alimentos[0], nutrientes: [
        { chave: "vitamina_b12", valor: "2", estado: "CONHECIDO" as const, unidade: "UG" as const },
        { chave: "calcio", valor: "30", estado: "CONHECIDO" as const, unidade: "MG" as const },
      ] }],
    }
    await importarLoteNutricional(lote, { checksumCalculado: lote.fonte.checksum })
    expect(await prisma.nutriente.findUnique({ where: { chave: "vitamina_b12" } })).toMatchObject({ nome: "Vitamina B12", grupo: "Vitaminas", unidade: "UG" })
    expect(await prisma.nutriente.findUnique({ where: { chave: "calcio" } })).toMatchObject({ nome: "Cálcio", grupo: "Minerais", unidade: "MG" })
  })
})
