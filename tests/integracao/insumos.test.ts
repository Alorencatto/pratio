import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { esquemaFiltrosInsumos, type DadosInsumo, type DadosPrecosEmLote, type FiltrosInsumos } from "@/lib/schemas/insumo"
import type { DadosFormularioInsumo } from "@/lib/schemas/formulario-insumo"
import { criarCategoriaDeInsumo, listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { garantirCatalogoNutricional } from "@/lib/services/plataforma/catalogo-nutricional"
import {
  atualizarInsumo,
  atualizarPrecosEmLote,
  criarInsumo,
  desativarInsumo,
  listarInsumos,
  obterInsumo,
} from "@/lib/services/insumos"
import { atualizarFormularioDeInsumo, criarFormularioDeInsumo } from "@/lib/services/formulario-insumo"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

/** RF-101 a RF-104 e RF-110: insumos, categorias e preço em lote, com isolamento de tenant. */

const FILTROS: FiltrosInsumos = { ativo: "true", limite: 50 }

function insumo(sobrescrever: Partial<DadosInsumo> = {}): DadosInsumo {
  return {
    nome: "Farinha de trigo",
    tipo: "INGREDIENTE",
    categoriaId: null,
    unidadeEntrada: "KG",
    embalagemQuantidade: 1,
    embalagemPrecoCentavos: 1200,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    ativo: true,
    ...sobrescrever,
  }
}

describe("insumos (RF-101 a RF-104, RF-110)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  describe("cadastro e custo", () => {
    it("converte kg para g e calcula o custo por unidade base (seção 10.2)", async () => {
      const { tenant, user } = await criarTenantDeTeste("Custo")
      const id = await criarInsumo(tenant.id, user.id, insumo({ unidadeEntrada: "KG", embalagemQuantidade: 1, embalagemPrecoCentavos: 1200 }))

      const lido = await obterInsumo(tenant.id, id, true)
      expect(lido).toMatchObject({
        nome: "Farinha de trigo",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 1200,
        custoPorUnidadeBaseCentavos: 1.2,
      })

      const historico = await prismaDoTenant(tenant.id).insumoPrecoHistorico.findMany({ where: { insumoId: id } })
      expect(historico).toHaveLength(1)
      expect(historico[0]?.origem).toBe("MANUAL")
    })

    it("recusa nome já usado no mesmo negócio (409 NOME_EM_USO)", async () => {
      const { tenant, user } = await criarTenantDeTeste("Nome")
      await criarInsumo(tenant.id, user.id, insumo())
      await expect(criarInsumo(tenant.id, user.id, insumo())).rejects.toMatchObject({ status: 409, code: "NOME_EM_USO" })
    })

    it("aceita o mesmo nome em outro negócio", async () => {
      const { tenant: a, user: ua } = await criarTenantDeTeste("A")
      const { tenant: b, user: ub } = await criarTenantDeTeste("B")
      await criarInsumo(a.id, ua.id, insumo())
      await expect(criarInsumo(b.id, ub.id, insumo())).resolves.toEqual(expect.any(String))
    })

    it("recusa categoria de outro negócio (422 CATEGORIA_INVALIDA)", async () => {
      const { tenant: a, user: ua } = await criarTenantDeTeste("A")
      const { tenant: b, user: ub } = await criarTenantDeTeste("B")
      const categoriaDeA = await criarCategoriaDeInsumo(a.id, "Secos")
      await expect(criarInsumo(b.id, ub.id, insumo({ categoriaId: categoriaDeA.id }))).rejects.toMatchObject({
        status: 422,
        code: "CATEGORIA_INVALIDA",
      })
      await expect(criarInsumo(a.id, ua.id, insumo({ categoriaId: categoriaDeA.id }))).resolves.toEqual(expect.any(String))
    })
  })

  describe("formulário completo", () => {
    function formulario(cadastro: DadosInsumo, ajustes: DadosFormularioInsumo["ajustes"] = { fornecedorPadraoId: null, xicaraNaBase: "240", colherNaBase: "15" }): DadosFormularioInsumo {
      return { cadastro, ajustes }
    }

    it("salva cadastro, medidas e fornecedor em uma operação", async () => {
      const { tenant, user } = await criarTenantDeTeste("Formulário")
      const resultado = await criarFormularioDeInsumo(tenant.id, user.id, {
        ...formulario(insumo()),
        fornecedor: { nome: "Fornecedor integrado", telefone: "11999999999", observacoes: "Entrega semanal", ativo: true },
      })
      const salvo = await prismaDoTenant(tenant.id).insumo.findUniqueOrThrow({ where: { id: resultado.id }, include: { fornecedorPadrao: true } })
      expect(salvo).toMatchObject({ nome: "Farinha de trigo", unidadeBase: "G", fornecedorPadrao: { nome: "Fornecedor integrado" } })
      expect(salvo.xicaraNaBase?.toString()).toBe("240")
      expect(salvo.colherNaBase?.toString()).toBe("15")
      expect(await prismaDoTenant(tenant.id).auditLog.count({ where: { entidadeId: resultado.id } })).toBeGreaterThan(0)
    })

    it("faz rollback quando um dependente é inválido", async () => {
      const { tenant, user } = await criarTenantDeTeste("Rollback formulário")
      await expect(criarFormularioDeInsumo(tenant.id, user.id, formulario(insumo({ nome: "Não deve persistir" }), { fornecedorPadraoId: "fornecedor-inexistente", xicaraNaBase: null, colherNaBase: null }))).rejects.toMatchObject({ status: 404 })
      expect(await prismaDoTenant(tenant.id).insumo.count()).toBe(0)
      expect(await prismaDoTenant(tenant.id).fornecedor.count()).toBe(0)
      expect(await prismaDoTenant(tenant.id).auditLog.count()).toBe(0)
    })

    it("não permite atualizar insumo de outro tenant", async () => {
      const a = await criarTenantDeTeste("Form A")
      const b = await criarTenantDeTeste("Form B")
      const id = await criarInsumo(a.tenant.id, a.user.id, insumo())
      await expect(atualizarFormularioDeInsumo(b.tenant.id, b.user.id, id, formulario(insumo({ nome: "Invadido" })))).rejects.toMatchObject({ status: 404 })
      expect((await obterInsumo(a.tenant.id, id, true))?.nome).toBe("Farinha de trigo")
    })

    it("persiste overrides nutricionais junto com o cadastro", async () => {
      const { tenant, user } = await criarTenantDeTeste("Nutrição no formulário")
      await garantirCatalogoNutricional()
      const nutriente = await prisma.nutriente.findUniqueOrThrow({ where: { chave: "calorias" } })
      const resultado = await criarFormularioDeInsumo(tenant.id, user.id, {
        ...formulario(insumo()),
        nutricao: { nutrientes: [{ nutrienteId: nutriente.id, valor: 123, estado: "CONHECIDO", unidade: "KCAL" }] },
      }, { permiteNutricao: true })
      expect(await prismaDoTenant(tenant.id).insumoNutriente.findUnique({ where: { tenantId_insumoId_nutrienteId: { tenantId: tenant.id, insumoId: resultado.id, nutrienteId: nutriente.id } } })).toMatchObject({ origem: "OVERRIDE", estado: "CONHECIDO" })
    })
  })

  describe("edição e histórico de preço", () => {
    it("trocar só o nome não grava histórico nem auditoria de preço", async () => {
      const { tenant, user } = await criarTenantDeTeste("Nome")
      const id = await criarInsumo(tenant.id, user.id, insumo())

      await atualizarInsumo(tenant.id, user.id, id, insumo({ nome: "Farinha integral" }))

      const db = prismaDoTenant(tenant.id)
      expect(await db.insumoPrecoHistorico.count({ where: { insumoId: id } })).toBe(1)
      expect(await db.auditLog.count({ where: { entidadeId: id, acao: "ALTERAR_PRECO" } })).toBe(0)
      expect((await obterInsumo(tenant.id, id, true))?.nome).toBe("Farinha integral")
    })

    it("mudar o preço grava histórico e auditoria com antes e depois", async () => {
      const { tenant, user } = await criarTenantDeTeste("Preco")
      const id = await criarInsumo(tenant.id, user.id, insumo())

      await atualizarInsumo(tenant.id, user.id, id, insumo({ embalagemPrecoCentavos: 1500 }))

      const db = prismaDoTenant(tenant.id)
      expect(await db.insumoPrecoHistorico.count({ where: { insumoId: id } })).toBe(2)
      const auditoria = await db.auditLog.findFirst({ where: { entidadeId: id, acao: "ALTERAR_PRECO" } })
      expect(auditoria?.antes).toEqual({ embalagemQtde: 1000, embalagemPrecoCentavos: 1200 })
      expect(auditoria?.depois).toEqual({ embalagemQtde: 1000, embalagemPrecoCentavos: 1500 })
      expect((await obterInsumo(tenant.id, id, true))?.custoPorUnidadeBaseCentavos).toBe(1.5)
    })

    it("não deixa renomear para um nome já usado", async () => {
      const { tenant, user } = await criarTenantDeTeste("Renomear")
      await criarInsumo(tenant.id, user.id, insumo({ nome: "Açúcar" }))
      const id = await criarInsumo(tenant.id, user.id, insumo({ nome: "Sal" }))
      await expect(atualizarInsumo(tenant.id, user.id, id, insumo({ nome: "Açúcar" }))).rejects.toMatchObject({ code: "NOME_EM_USO" })
    })

    it("desativar tira o insumo das listas, sem apagar", async () => {
      const { tenant, user } = await criarTenantDeTeste("Desativar")
      const id = await criarInsumo(tenant.id, user.id, insumo())
      await desativarInsumo(tenant.id, id)

      expect((await listarInsumos(tenant.id, FILTROS, true)).itens).toHaveLength(0)
      expect((await listarInsumos(tenant.id, { ...FILTROS, ativo: "todos" }, true)).itens.map((i) => i.id)).toEqual([id])
    })
  })

  describe("listagem", () => {
    it("RF-101/102/104: mantém categoria, tipo, situação e busca nas duas páginas isoladas", async () => {
      const a = await criarTenantDeTeste("Filtro A")
      const b = await criarTenantDeTeste("Filtro B")
      const categoria = await criarCategoriaDeInsumo(a.tenant.id, "Secos")
      for (const nome of ["Farinha A", "Farinha B", "Farinha C"]) {
        await criarInsumo(a.tenant.id, a.user.id, insumo({ nome, categoriaId: categoria.id }))
      }
      await criarInsumo(a.tenant.id, a.user.id, insumo({ nome: "Farinha embalagem", tipo: "EMBALAGEM", categoriaId: categoria.id, unidadeEntrada: "UN" }))
      await criarInsumo(a.tenant.id, a.user.id, insumo({ nome: "Farinha outra", categoriaId: null }))
      await criarInsumo(a.tenant.id, a.user.id, insumo({ nome: "Farinha inativa", categoriaId: categoria.id, ativo: false }))
      await criarInsumo(b.tenant.id, b.user.id, insumo({ nome: "Farinha B", categoriaId: null }))

      const filtros = esquemaFiltrosInsumos.parse({ categoriaId: categoria.id, tipo: "INGREDIENTE", ativo: "true", busca: "FARINHA", limite: "2" })
      const primeira = await listarInsumos(a.tenant.id, filtros, false)
      const segunda = await listarInsumos(a.tenant.id, { ...filtros, cursor: primeira.proximoCursor! }, false)
      expect(primeira.itens.map((item) => item.nome)).toEqual(["Farinha A", "Farinha B"])
      expect(segunda.itens.map((item) => item.nome)).toEqual(["Farinha C"])
      expect(segunda.proximoCursor).toBeNull()
      expect(primeira.itens[0]?.custoPorUnidadeBaseCentavos).toBeNull()
      expect((await listarInsumos(b.tenant.id, filtros, true)).itens).toEqual([])
      expect((await listarInsumos(a.tenant.id, { ...filtros, ativo: "false" }, true)).itens.map((item) => item.nome)).toEqual(["Farinha inativa"])
    })
    it("pagina por cursor sem repetir nem pular itens", async () => {
      const { tenant, user } = await criarTenantDeTeste("Paginacao")
      // Nomes só com ASCII: a ordem do banco não depende da collation do servidor.
      for (const nome of ["Arroz", "Feijao", "Milho", "Acucar", "Sal"]) {
        await criarInsumo(tenant.id, user.id, insumo({ nome }))
      }

      const vistos: string[] = []
      let cursor: string | undefined
      let paginas = 0
      do {
        const pagina = await listarInsumos(tenant.id, { ...FILTROS, limite: 2, cursor }, true)
        vistos.push(...pagina.itens.map((i) => i.nome))
        cursor = pagina.proximoCursor ?? undefined
        paginas += 1
      } while (cursor)

      expect(vistos).toEqual(["Acucar", "Arroz", "Feijao", "Milho", "Sal"])
      expect(paginas).toBe(3)
    })

    it("busca por parte do nome, sem diferenciar maiúsculas", async () => {
      const { tenant, user } = await criarTenantDeTeste("Busca")
      await criarInsumo(tenant.id, user.id, insumo({ nome: "Farinha de trigo" }))
      await criarInsumo(tenant.id, user.id, insumo({ nome: "Açúcar" }))
      const achados = await listarInsumos(tenant.id, { ...FILTROS, busca: "FARINHA" }, true)
      expect(achados.itens.map((i) => i.nome)).toEqual(["Farinha de trigo"])
    })

    it("não devolve custo para quem não edita o catálogo (seção 8.4)", async () => {
      const { tenant, user } = await criarTenantDeTeste("Visao")
      await criarInsumo(tenant.id, user.id, insumo())
      const semCusto = await listarInsumos(tenant.id, FILTROS, false)
      expect(semCusto.itens[0]).toMatchObject({ embalagemPrecoCentavos: null, custoPorUnidadeBaseCentavos: null })
    })

    it("lista e cria categorias de insumo do próprio negócio", async () => {
      const { tenant } = await criarTenantDeTeste("Categorias")
      await criarCategoriaDeInsumo(tenant.id, "Laticínios")
      await criarCategoriaDeInsumo(tenant.id, "Secos")
      expect((await listarCategoriasDeInsumo(tenant.id)).map((c) => c.nome)).toEqual(["Laticínios", "Secos"])
      await expect(criarCategoriaDeInsumo(tenant.id, "Secos")).rejects.toMatchObject({ code: "CATEGORIA_EXISTENTE" })
    })
  })

  describe("preço em lote (RF-110)", () => {
    it("altera só os preços que mudaram, com histórico e auditoria por insumo", async () => {
      const { tenant, user } = await criarTenantDeTeste("Lote")
      const a = await criarInsumo(tenant.id, user.id, insumo({ nome: "Arroz" }))
      const b = await criarInsumo(tenant.id, user.id, insumo({ nome: "Feijão" }))

      const dados: DadosPrecosEmLote = {
        itens: [
          { id: a, embalagemPrecoCentavos: 1800 },
          { id: b, embalagemPrecoCentavos: 1200 }, // igual ao atual
        ],
      }
      expect(await atualizarPrecosEmLote(tenant.id, user.id, dados)).toMatchObject({ alterados: 1, produtosImpactados: [] })

      expect((await obterInsumo(tenant.id, a, true))?.embalagemPrecoCentavos).toBe(1800)
      expect(await prismaDoTenant(tenant.id).insumoPrecoHistorico.count({ where: { insumoId: b } })).toBe(1)
      expect(await prismaDoTenant(tenant.id).auditLog.count({ where: { entidadeId: a, acao: "ALTERAR_PRECO" } })).toBe(1)
    })

    it("é tudo ou nada: um id de outro negócio bloqueia o lote inteiro", async () => {
      const { tenant: a, user: ua } = await criarTenantDeTeste("LoteA")
      const { tenant: b, user: ub } = await criarTenantDeTeste("LoteB")
      const meu = await criarInsumo(a.id, ua.id, insumo({ nome: "Milho" }))
      const alheio = await criarInsumo(b.id, ub.id, insumo({ nome: "Aveia" }))

      await expect(
        atualizarPrecosEmLote(a.id, ua.id, {
          itens: [
            { id: meu, embalagemPrecoCentavos: 900 },
            { id: alheio, embalagemPrecoCentavos: 900 },
          ],
        }),
      ).rejects.toMatchObject({ status: 404 })

      expect((await obterInsumo(a.id, meu, true))?.embalagemPrecoCentavos).toBe(1200)
      expect((await obterInsumo(b.id, alheio, true))?.embalagemPrecoCentavos).toBe(1200)
    })
  })

  describe("isolamento entre tenants", () => {
    it("o tenant B não lê, não edita, não desativa e não altera preço de insumos do A", async () => {
      const { tenant: a, user: ua } = await criarTenantDeTeste("IsoA")
      const { tenant: b, user: ub } = await criarTenantDeTeste("IsoB")
      const idDoA = await criarInsumo(a.id, ua.id, insumo({ nome: "Ovo" }))

      expect(await obterInsumo(b.id, idDoA, true)).toBeNull()
      await expect(atualizarInsumo(b.id, ub.id, idDoA, insumo({ nome: "Invadido" }))).rejects.toMatchObject({ status: 404 })
      await expect(desativarInsumo(b.id, idDoA)).rejects.toMatchObject({ status: 404 })
      expect((await listarInsumos(b.id, { ...FILTROS, ativo: "todos" }, true)).itens).toHaveLength(0)

      const deA = await obterInsumo(a.id, idDoA, true)
      expect(deA).toMatchObject({ nome: "Ovo", ativo: true, embalagemPrecoCentavos: 1200 })
    })
  })
})
