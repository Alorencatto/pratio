import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaGerarListaCompras, esquemaMarcarComprados } from "@/lib/schemas/lista-compras"
import { gerarPdfDaLista, gerarTextoDaLista } from "@/lib/services/lista-compras-exportacao"
import { gerarOuAbrirLista, marcarComprados } from "@/lib/services/listas-compras"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

async function cenario() {
  const c = await montarCenarioDeProducao("Exportação A")
  await c.pedido(1, 3, "CONFIRMADO")
  await c.pedido(2, 2, "CONFIRMADO")
  const { lista } = await gerarOuAbrirLista(c.tenant.id, c.ator, esquemaGerarListaCompras.parse({ de: diaDaquiA(1), ate: diaDaquiA(2) }))
  const farinha = lista.itens.find((i) => i.nome === "Farinha")!
  await marcarComprados(c.tenant.id, c.ator, lista.id, esquemaMarcarComprados.parse({ itens: [{ id: farinha.id, comprado: true }] }))
  return { ...c, lista }
}

const conteudoDoPdf = (pdf: Uint8Array) => Buffer.from(pdf).toString("latin1")

describe("compartilhamento da lista de compras RF-508", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("texto do Dono traz período, itens, estado e custos", async () => {
    const c = await cenario()
    const { texto, titulo } = await gerarTextoDaLista(c.tenant.id, "DONO", c.lista.id)
    expect(titulo).toContain("Compras de")
    expect(texto).toContain(`Período: ${diaDaquiA(1).split("-").reverse().join("/")} a ${diaDaquiA(2).split("-").reverse().join("/")} · versão 1`)
    expect(texto).toContain("Pedidos pendentes: não incluídos")
    expect(texto).toContain("[x] Farinha: 1,6 kg (2 embalagens de 1 kg) · R$ 10,00")
    expect(texto).toContain("[ ] Caixa: 5 un (1 embalagem de 10 un) · R$ 15,00")
    expect(texto).toContain("1 de 2 itens comprados")
    expect(texto).toContain("Custo estimado: R$ 25,00")
  })

  it("texto da Cozinha não contém nenhum valor nem a palavra custo", async () => {
    const c = await cenario()
    const { texto } = await gerarTextoDaLista(c.tenant.id, "COZINHA", c.lista.id)
    expect(texto).toContain("[x] Farinha: 1,6 kg (2 embalagens de 1 kg)")
    expect(texto).not.toContain("R$")
    expect(texto.toLowerCase()).not.toContain("custo")
  })

  it("PDF é um arquivo %PDF legível, monocromático e com custos só para Dono e Gerente", async () => {
    const c = await cenario()
    const dono = await gerarPdfDaLista(c.tenant.id, "DONO", c.lista.id)
    expect(Buffer.from(dono.pdf).subarray(0, 4).toString()).toBe("%PDF")
    expect(dono.nomeDoArquivo).toBe(`lista-de-compras-v1-${diaDaquiA(1)}.pdf`)
    const textoDono = conteudoDoPdf(dono.pdf)
    for (const trecho of ["Exportação A", "Farinha", "Caixa", "Sem categoria", "R$ 10,00", "Custo estimado: R$ 25,00", "[x] comprado", "[ ] pendente"]) {
      expect(textoDono, trecho).toContain(trecho)
    }
    // Monocromático: nenhum operador de cor RGB (apenas cinza/preto).
    expect(textoDono).not.toMatch(/\d(\.\d+)? \d(\.\d+)? \d(\.\d+)? (rg|RG)\b/)

    const cozinha = await gerarPdfDaLista(c.tenant.id, "COZINHA", c.lista.id)
    expect(Buffer.from(cozinha.pdf).subarray(0, 4).toString()).toBe("%PDF")
    const textoCozinha = conteudoDoPdf(cozinha.pdf)
    expect(textoCozinha).toContain("Farinha")
    expect(textoCozinha).not.toContain("R$")
    expect(textoCozinha).not.toContain("Custo")
  })

  it("a fonte é o snapshot: mudar preço, nome ou pedidos depois não altera texto nem PDF", async () => {
    const c = await cenario()
    const antes = await gerarTextoDaLista(c.tenant.id, "DONO", c.lista.id)
    const db = prismaDoTenant(c.tenant.id)
    await db.insumo.update({ where: { id: c.farinhaId }, data: { embalagemPrecoCentavos: 9999, nome: "Farinha renomeada" } })
    await db.pedido.updateMany({ where: {}, data: { status: "CANCELADO" } })
    expect(await gerarTextoDaLista(c.tenant.id, "DONO", c.lista.id)).toEqual(antes)
    expect(conteudoDoPdf((await gerarPdfDaLista(c.tenant.id, "DONO", c.lista.id)).pdf)).toContain("R$ 10,00")
  })

  it("lista inexistente, de outro tenant ou papel sem acesso falham em português", async () => {
    const a = await cenario()
    const b = await cenario()
    await expect(gerarTextoDaLista(a.tenant.id, "DONO", "inexistente")).rejects.toMatchObject({ status: 404, message: "Lista de compras não encontrado." })
    await expect(gerarPdfDaLista(a.tenant.id, "DONO", "inexistente")).rejects.toMatchObject({ status: 404 })
    await expect(gerarTextoDaLista(b.tenant.id, "DONO", a.lista.id)).rejects.toMatchObject({ status: 404 })
    await expect(gerarPdfDaLista(b.tenant.id, "DONO", a.lista.id)).rejects.toMatchObject({ status: 404 })
    for (const papel of ["ATENDENTE", "ENTREGADOR"] as const) {
      await expect(gerarTextoDaLista(a.tenant.id, papel, a.lista.id)).rejects.toMatchObject({ status: 403 })
      await expect(gerarPdfDaLista(a.tenant.id, papel, a.lista.id)).rejects.toMatchObject({ status: 403 })
    }
  })
})
