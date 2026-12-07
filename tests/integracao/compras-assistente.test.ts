import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { POST as POSTLeitura } from "@/app/api/assistente/v1/compras/leitura/route"
import { POST as POSTVinculo } from "@/app/api/assistente/v1/vinculos/route"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { normalizarTextoDeCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"
import { prisma } from "@/lib/prisma"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { gerarCodigoDeVinculo } from "@/lib/services/plataforma/assistente-vinculos"
import { reiniciarLimitesParaTestes } from "@/lib/auth/rate-limit"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const SEGREDO = "segredo-assistente-compra-foto-32chars-xxx"

function headersCanal(extra: Record<string, string> = {}) {
  return {
    "content-type": "application/json",
    "x-pratio-assistente-segredo": SEGREDO,
    "x-pratio-canal": "telegram",
    "x-pratio-usuario-canal": "9101",
    "x-pratio-chat-id": "9101",
    ...extra,
  }
}

async function prepararTenantComEstoque(nome: string, usuarioCanal = "9101") {
  const { tenant, user } = await criarTenantDeTeste(nome)
  const db = prismaDoTenant(tenant.id)
  await db.tenantModulo.create({ data: { tenantId: tenant.id, modulo: "ESTOQUE", ativo: true } })
  const frango = await db.insumo.create({
    data: {
      tenantId: tenant.id,
      nome: "Frango",
      unidadeBase: "G",
      embalagemQtde: 1000,
      embalagemPrecoCentavos: 1800,
      custoPorUnidadeBaseCentavos: 1.8,
    },
  })
  const arroz = await db.insumo.create({
    data: {
      tenantId: tenant.id,
      nome: "Arroz",
      unidadeBase: "G",
      embalagemQtde: 1000,
      embalagemPrecoCentavos: 650,
      custoPorUnidadeBaseCentavos: 0.65,
    },
  })
  await db.apelidoInsumo.create({
    data: {
      tenantId: tenant.id,
      insumoId: frango.id,
      textoNormalizado: normalizarTextoDeCorrespondencia("FILE PEITO FGO KG"),
      escopoFornecedor: "",
    },
  })
  const { codigo } = await gerarCodigoDeVinculo(tenant.id, user.id)
  await POSTVinculo(
    new Request("http://localhost/api/assistente/v1/vinculos", {
      method: "POST",
      headers: headersCanal({
        "x-pratio-usuario-canal": usuarioCanal,
        "x-pratio-chat-id": usuarioCanal,
      }),
      body: JSON.stringify({ codigo }),
    }),
    { params: Promise.resolve({}) },
  )
  const vinculo = await db.vinculoCanal.findFirstOrThrow({
    where: { userId: user.id, canal: "TELEGRAM", usuarioCanal },
  })
  return { tenant, user, db, frango, arroz, vinculo, usuarioCanal }
}

describe("compra por foto/texto no assistente (#178)", () => {
  beforeAll(async () => {
    process.env.PRATIO_ASSISTENTE_SEGREDO = SEGREDO
    reiniciarEnvParaTestes()
    await limparBanco()
  })
  afterAll(async () => {
    delete process.env.PRATIO_ASSISTENTE_SEGREDO
    reiniciarEnvParaTestes()
    await prisma.$disconnect()
  })
  beforeEach(async () => {
    reiniciarLimitesParaTestes()
    await limparBanco()
    process.env.PRATIO_ASSISTENTE_SEGREDO = SEGREDO
    reiniciarEnvParaTestes()
  })

  it("lê JSON, casa por apelido, registra só ALTA e deixa pendente no rascunho", async () => {
    const { tenant, user, db, frango, vinculo } = await prepararTenantComEstoque("Compra Assistente")

    const leitura = await POSTLeitura(
      new Request("http://localhost/api/assistente/v1/compras/leitura", {
        method: "POST",
        headers: headersCanal(),
        body: JSON.stringify({
          estabelecimento: "Atacado Teste",
          data: "2026-12-07",
          itens: [
            { descricao: "FILE PEITO FGO KG", quantidade: 10, unidade: "KG", precoTotal: 180 },
            { descricao: "Item sem cadastro XYZ", quantidade: 1, unidade: "UN", precoTotal: 9.9 },
          ],
        }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(leitura.status, await leitura.clone().text()).toBe(200)
    const corpo = await leitura.json() as {
      dados: {
        rascunhoId: string
        totalCentavos: number
        casados: { descricao: string }[]
        pendentes: { descricao: string }[]
        linkPainel: string
      }
    }
    expect(corpo.dados.casados).toHaveLength(1)
    expect(corpo.dados.pendentes).toHaveLength(1)
    expect(corpo.dados.totalCentavos).toBe(18990)
    expect(corpo.dados.linkPainel).toContain(`rascunho=${corpo.dados.rascunhoId}`)

    const ctx = {
      tenantId: tenant.id,
      userId: user.id,
      nomeUsuario: user.nome,
      papel: "DONO" as const,
      vinculoId: vinculo.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "9101",
      chatId: "9101",
      timezone: "America/Sao_Paulo",
    }
    const preparo = await prepararAcao(ctx, {
      tipo: "COMPRA_REGISTRAR",
      parametros: { rascunhoId: corpo.dados.rascunhoId },
    }, "compra-1")
    expect(preparo).toMatchObject({ acaoId: expect.any(String) })
    if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("sem ação")

    const confirmado = await resolverAcao(ctx, preparo.acaoId, "confirmar") as {
      compraId: string
      pendentes: number
      linkPainel: string | null
    }
    expect(confirmado.pendentes).toBe(1)
    expect(confirmado.linkPainel).toContain("rascunho=")

    const compra = await db.compra.findFirstOrThrow({ where: { id: confirmado.compraId } })
    expect(compra.status).toBe("LANCADA")
    expect(compra.totalCentavos).toBe(18000)
    const itens = await db.compraItem.findMany({ where: { compraId: compra.id } })
    expect(itens).toHaveLength(1)
    expect(itens[0]?.insumoId).toBe(frango.id)
    expect(itens[0]?.atualizaCusto).toBe(true)

    const rascunho = await db.rascunhoCompra.findFirstOrThrow({ where: { id: corpo.dados.rascunhoId } })
    expect(rascunho.status).toBe("PARCIAL")
    const itensRascunho = rascunho.itens as { status: string; descricao: string }[]
    expect(itensRascunho.filter((i) => i.status === "REGISTRADO")).toHaveLength(1)
    expect(itensRascunho.filter((i) => i.status === "PENDENTE")).toHaveLength(1)
  })

  it("nega vínculo revogado na leitura", async () => {
    const { db, vinculo } = await prepararTenantComEstoque("Revogado")
    await db.vinculoCanal.update({ where: { id: vinculo.id }, data: { revogadoEm: new Date() } })

    const leitura = await POSTLeitura(
      new Request("http://localhost/api/assistente/v1/compras/leitura", {
        method: "POST",
        headers: headersCanal(),
        body: JSON.stringify({
          itens: [{ descricao: "Arroz", quantidade: 1, unidade: "KG", precoTotal: 6.5 }],
        }),
      }),
      { params: Promise.resolve({}) },
    )
    expect(leitura.status).toBe(401)
    await expect(leitura.json()).resolves.toMatchObject({ code: "VINCULO_NAO_ENCONTRADO" })
  })

  it("não lê rascunho de outro tenant", async () => {
    const a = await prepararTenantComEstoque("Tenant A Compra", "9201")
    const b = await prepararTenantComEstoque("Tenant B Compra", "9202")
    const rascunho = await a.db.rascunhoCompra.create({
      data: {
        tenantId: a.tenant.id,
        origem: "ASSISTENTE",
        itens: [],
        expiraEm: new Date(Date.now() + 86_400_000),
        criadoPorId: a.user.id,
      },
    })
    const { obterRascunhoDeCompra } = await import("@/lib/services/rascunhos-compra")
    await expect(obterRascunhoDeCompra(b.tenant.id, rascunho.id)).rejects.toMatchObject({ status: 404 })
  })
})
