import { listarLotesDeEstoque } from "@/lib/services/consulta-de-lotes"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { GET, PATCH } from "@/app/api/v1/estoque/insumos/route"
import { GET as historico, POST } from "@/app/api/v1/estoque/movimentacoes/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { atualizarInsumo, criarInsumo } from "@/lib/services/insumos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["ESTOQUE"] }))
vi.mock("@/lib/auth/contexto", () => ({
  obterContexto: async () => sessao,
  temTenant: () => true,
}))

const base = {
  nome: "Farinha", tipo: "INGREDIENTE", unidadeEntrada: "KG", embalagemQuantidade: 1,
  embalagemPrecoCentavos: 1200, categoriaId: null, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
} as const

async function cenario() {
  const { tenant, user } = await criarTenantDeTeste()
  const id = await criarInsumo(tenant.id, user.id, base)
  Object.assign(sessao, { tenantId: tenant.id, userId: user.id, papel: "DONO", modulos: ["ESTOQUE"] })
  return { tenant, user, id }
}

function req(method: string, path: string, dados?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), { method, headers: { Origin: origem }, body: JSON.stringify(dados) })
}
const params = { params: Promise.resolve({}) }
const movimentar = (insumoId: string, tipo: string, quantidade: string) =>
  POST(req("POST", "/api/v1/estoque/movimentacoes", {
    insumoId,
    tipo,
    quantidade,
    motivo: "Contagem da cozinha",
    ...(tipo === "PERDA" ? { motivoPadrao: "OUTRO" } : {}),
  }), params)

describe("RF-801/RF-802 estoque de insumos", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("exige validade e isola a consulta e a perda direcionada por lote", async () => {
    const { tenant, id } = await cenario()
    const db = prismaDoTenant(tenant.id)
    await db.insumo.update({ where: { id }, data: { exigeValidade: true } })
    expect((await movimentar(id, "ENTRADA", "4")).status).toBe(409)
    expect(await db.estoqueInsumo.count()).toBe(0)

    const registrar = (dados: object) => POST(req("POST", "/api/v1/estoque/movimentacoes", dados), params)
    expect((await registrar({ insumoId: id, tipo: "ENTRADA", quantidade: "4", validade: "2000-01-01", codigoLote: "V1", motivo: "Recebimento" })).status).toBe(201)
    const [lote] = await listarLotesDeEstoque(tenant.id, "2026-12-04")
    expect(lote).toMatchObject({ codigo: "V1", alerta: "vencidos", quantidade: "4" })
    const outro = await criarTenantDeTeste("Outro estoque")
    const outroId = await criarInsumo(outro.tenant.id, outro.user.id, base)
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id })
    expect(await listarLotesDeEstoque(outro.tenant.id, "2026-12-04")).toEqual([])
    expect((await movimentar(outroId, "ENTRADA", "4")).status).toBe(201)
    expect((await registrar({ insumoId: outroId, tipo: "PERDA", quantidade: "4", loteId: lote!.id, motivo: "Descarte", motivoPadrao: "VENCIDO" })).status).toBe(409)
    expect((await db.loteEstoque.findUniqueOrThrow({ where: { id: lote!.id } })).quantidade.toNumber()).toBe(4)
    Object.assign(sessao, { tenantId: tenant.id })
    expect((await registrar({ insumoId: id, tipo: "PERDA", quantidade: "4", loteId: lote!.id, motivo: "Descarte", motivoPadrao: "VENCIDO" })).status).toBe(201)
    expect((await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: id } })).qtdeAtual.toNumber()).toBe(0)
    expect(await listarLotesDeEstoque(tenant.id, "2026-12-04")).toEqual([])
  })

  it("registra contagem inicial, perda, mínimo e histórico com saldos", async () => {
    const { tenant, user, id } = await cenario()
    expect(await (await movimentar(id, "AJUSTE", "1500.250")).json()).toMatchObject({ saldoAnterior: "0", saldoAtual: "1500.250" })
    expect((await movimentar(id, "PERDA", "250.125")).status).toBe(201)
    expect((await PATCH(req("PATCH", "/api/v1/estoque/insumos", { insumoId: id, minimo: "1400" }), params)).status).toBe(200)
    const lista = await (await GET(req("GET", "/api/v1/estoque/insumos"), params)).json()
    expect(lista.itens).toMatchObject([{ id, unidadeBase: "G", saldo: "1250.125", abaixoDoMinimo: true }])
    const pagina = await (await historico(req("GET", `/api/v1/estoque/movimentacoes?insumoId=${id}`), params)).json()
    expect(pagina.itens[0]).toMatchObject({ tipo: "PERDA", motivoPadrao: "OUTRO", saldoAnterior: "1500.25", saldoAtual: "1250.125" })
    await expect(atualizarInsumo(tenant.id, user.id, id, { ...base, unidadeEntrada: "UN" })).rejects.toMatchObject({ code: "UNIDADE_COM_ESTOQUE" })
  })

  it("exige motivo padronizado na perda e Cozinha registra sem custos no payload ou resposta", async () => {
    const { tenant, id } = await cenario()
    const db = prismaDoTenant(tenant.id)
    expect((await movimentar(id, "ENTRADA", "10")).status).toBe(201)
    const semMotivo = await POST(req("POST", "/api/v1/estoque/movimentacoes", {
      insumoId: id, tipo: "PERDA", quantidade: "2", motivo: "Descarte",
    }), params)
    expect(semMotivo.status).toBe(422)

    Object.assign(sessao, { papel: "COZINHA", modulos: ["ESTOQUE"] })
    const resposta = await POST(req("POST", "/api/v1/estoque/movimentacoes", {
      insumoId: id, tipo: "PERDA", quantidade: "2", motivo: "Sobrou do dia", motivoPadrao: "SOBRA_DIA",
    }), params)
    expect(resposta.status).toBe(201)
    const corpo = await resposta.json()
    expect(Object.keys(corpo).sort()).toEqual(["id", "saldoAnterior", "saldoAtual"])
    expect(JSON.stringify(corpo)).not.toMatch(/custo|preco|valor/i)

    const registro = await db.movimentacaoEstoque.findFirstOrThrow({ where: { insumoId: id, tipo: "PERDA" } })
    expect(registro).toMatchObject({ motivo: "Sobrou do dia", motivoPadrao: "SOBRA_DIA" })
    const pagina = await (await historico(req("GET", `/api/v1/estoque/movimentacoes?insumoId=${id}`), params)).json()
    expect(pagina.itens[0]).toMatchObject({ tipo: "PERDA", motivo: "Sobrou do dia", motivoPadrao: "SOBRA_DIA" })
    expect(JSON.stringify(pagina)).not.toMatch(/custo|preco|valor/i)
  })

  it("filtra a busca do autocomplete por nome", async () => {
    const { tenant, user } = await cenario()
    await criarInsumo(tenant.id, user.id, { ...base, nome: "Açúcar mascavo" })
    const lista = await (await GET(req("GET", `/api/v1/estoque/insumos?busca=${encodeURIComponent("Açúcar")}`), params)).json()
    expect(lista.itens.map((item: { nome: string }) => item.nome)).toEqual(["Açúcar mascavo"])
  })

  it("pagina em 15 e filtra itens abaixo do mínimo", async () => {
    const { tenant, user, id } = await cenario()
    expect((await movimentar(id, "AJUSTE", "100")).status).toBe(201)
    expect((await PATCH(req("PATCH", "/api/v1/estoque/insumos", { insumoId: id, minimo: "200" }), params)).status).toBe(200)
    for (let i = 0; i < 16; i++) {
      await criarInsumo(tenant.id, user.id, { ...base, nome: `Insumo lista ${String(i).padStart(2, "0")}` })
    }
    const primeira = await (await GET(req("GET", "/api/v1/estoque/insumos"), params)).json()
    expect(primeira.itens).toHaveLength(15)
    expect(primeira.proximoCursor).toBeTruthy()
    const abaixo = await (await GET(req("GET", "/api/v1/estoque/insumos?situacao=abaixo"), params)).json()
    expect(abaixo.itens).toMatchObject([{ id, abaixoDoMinimo: true }])
  })

  it("não perde saldo nem grava histórico inválido com saídas simultâneas", async () => {
    const { tenant, id } = await cenario()
    expect((await movimentar(id, "ENTRADA", "10")).status).toBe(201)
    const respostas = await Promise.all([movimentar(id, "SAIDA", "8"), movimentar(id, "SAIDA", "8")])
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409])
    const db = prismaDoTenant(tenant.id)
    expect((await db.estoqueInsumo.findFirstOrThrow()).qtdeAtual.toString()).toBe("2")
    expect(await db.movimentacaoEstoque.count()).toBe(2)
  })

  it("isola leitura, histórico, saldo e mínimo, e exige módulo e papel", async () => {
    const { id } = await cenario()
    const outro = await criarTenantDeTeste("Outro")
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id })
    expect(await (await GET(req("GET", "/api/v1/estoque/insumos"), params)).json()).toMatchObject({ itens: [] })
    expect((await historico(req("GET", `/api/v1/estoque/movimentacoes?insumoId=${id}`), params)).status).toBe(404)
    expect((await movimentar(id, "ENTRADA", "1")).status).toBe(404)
    expect((await PATCH(req("PATCH", "/api/v1/estoque/insumos", { insumoId: id, minimo: "1" }), params)).status).toBe(404)
    sessao.papel = "ATENDENTE"
    expect((await GET(req("GET", "/api/v1/estoque/insumos"), params)).status).toBe(403)
    sessao.papel = "COZINHA"
    sessao.modulos = []
    expect((await GET(req("GET", "/api/v1/estoque/insumos"), params)).status).toBe(403)
    sessao.modulos = ["ESTOQUE"]
    expect((await GET(req("GET", "/api/v1/estoque/insumos"), params)).status).toBe(200)
  })
})
