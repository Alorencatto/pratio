import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import Decimal from "decimal.js"
import type { Prisma } from "@/lib/generated/prisma/client"
import { daDataDoBanco, paraDataDoBanco } from "@/lib/domain/datas"
import { LIMITE_ESTOQUE } from "@/lib/domain/estoque-insumo"
import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosCompra } from "@/lib/schemas/compra"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { recalcularCascata } from "./cascata"

const SELECAO = {
  id: true, data: true, totalCentavos: true, observacoes: true, fornecedorId: true,
  fornecedor: { select: { nome: true } },
  itens: { select: {
    insumoId: true, quantidade: true, precoTotalCentavos: true, atualizaCusto: true,
    insumo: { select: { nome: true, unidadeBase: true } },
  } },
} as const

function resumir(compra: Prisma.CompraGetPayload<{ select: typeof SELECAO }>) {
  return { ...compra, data: daDataDoBanco(compra.data), itens: compra.itens.map((item) => ({
    ...item, quantidade: item.quantidade.toString(),
  })) }
}

export async function listarComprasRegistradas(tenantId: string, cursor?: string, limite = LIMITE_PADRAO_LISTA) {
  const db = prismaDoTenant(tenantId)
  if (cursor && !await db.compra.findFirst({ where: { id: cursor }, select: { id: true } })) throw naoEncontrado("Compra")
  const compras = await db.compra.findMany({
    orderBy: [{ data: "desc" }, { id: "desc" }], take: limite + 1, select: SELECAO,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  })
  const itens = compras.slice(0, limite).map(resumir)
  return { itens, proximoCursor: compras.length > limite ? itens.at(-1)!.id : null }
}

export async function registrarCompra(tenantId: string, userId: string, dados: DadosCompra) {
  const db = prismaDoTenant(tenantId)
  const totalCentavos = dados.itens.reduce((total, item) => total + item.precoTotalCentavos, 0)
  if (totalCentavos > 2_147_483_647) throw new ErroDeNegocio(422, "TOTAL_ACIMA_DO_LIMITE", "O total da compra ultrapassa o limite.")
  const ids = dados.itens.map((item) => item.insumoId)
  const dadosOrdenados = [...dados.itens].sort((a, b) => a.insumoId.localeCompare(b.insumoId))
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      return await db.$transaction(async (tx) => {
        const anterior = await tx.compra.findFirst({ where: { id: dados.id }, select: SELECAO })
        if (anterior) {
          const igual = daDataDoBanco(anterior.data) === dados.data && anterior.fornecedorId === dados.fornecedorId
            && (anterior.observacoes ?? "") === dados.observacoes && anterior.itens.length === dados.itens.length
            && anterior.itens.every((i) => dados.itens.some((d) => i.insumoId === d.insumoId && i.insumo.unidadeBase === d.unidadeBase && i.quantidade.eq(d.quantidade)
              && i.precoTotalCentavos === d.precoTotalCentavos && i.atualizaCusto === d.atualizaCusto))
          if (!igual) throw conflito("COMPRA_JA_REGISTRADA", "Esta solicitação já registrou uma compra com outros dados.")
          return { compra: resumir(anterior), repetida: true, produtosImpactados: [], alertas: [] }
        }
        if (dados.fornecedorId && !await tx.fornecedor.findFirst({ where: { id: dados.fornecedorId, ativo: true }, select: { id: true } })) {
          throw naoEncontrado("Fornecedor ativo")
        }
        const insumos = await tx.insumo.findMany({
          where: { id: { in: ids }, ativo: true },
          select: { id: true, nome: true, unidadeBase: true, embalagemQtde: true, custoPorUnidadeBaseCentavos: true },
        })
        if (insumos.length !== ids.length) throw naoEncontrado("Um ou mais insumos ativos")
        const porId = new Map(insumos.map((insumo) => [insumo.id, insumo]))
        await tx.compra.create({ data: {
          id: dados.id, tenantId, fornecedorId: dados.fornecedorId, data: paraDataDoBanco(dados.data),
          totalCentavos, observacoes: dados.observacoes || null,
        } })
        const alterados: string[] = []
        const alertas: { nome: string; percentual: number }[] = []
        for (const item of dadosOrdenados) {
          const insumo = porId.get(item.insumoId)!
          if (item.unidadeBase !== insumo.unidadeBase) throw conflito("UNIDADE_DESATUALIZADA", `${insumo.nome}: confira a unidade atual e refaça a linha.`)
          const quantidade = new Decimal(item.quantidade)
          if (insumo.unidadeBase === "UN" && !quantidade.isInteger()) {
            throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", `${insumo.nome}: informe um número inteiro de unidades.`)
          }
          const where = { insumoId: insumo.id }
          const saldo = await tx.estoqueInsumo.findUnique({ where, select: { qtdeAtual: true } })
          const saldoAnterior = saldo?.qtdeAtual.toString() ?? "0"
          const saldoAtual = new Decimal(saldoAnterior).plus(quantidade)
          if (saldoAtual.gt(LIMITE_ESTOQUE)) throw conflito("SALDO_ACIMA_DO_LIMITE", `${insumo.nome}: o saldo ultrapassa o limite.`)
          const qtdeAtual = saldoAtual.toFixed(3)
          await tx.estoqueInsumo.upsert({ where, create: { tenantId, ...where, qtdeAtual }, update: { qtdeAtual } })
          await tx.movimentacaoEstoque.create({
            data: { tenantId, userId, ...where, compraId: dados.id, tipoItem: "INSUMO", tipo: "ENTRADA",
              quantidade: quantidade.toFixed(3), saldoAnterior, saldoAtual: qtdeAtual, motivo: "Compra registrada" },
          })
          await tx.compraItem.create({ data: { tenantId, compraId: dados.id, insumoId: item.insumoId, quantidade: item.quantidade, precoTotalCentavos: item.precoTotalCentavos, atualizaCusto: item.atualizaCusto } })
          if (!item.atualizaCusto) continue
          const custoExato = new Decimal(item.precoTotalCentavos).div(quantidade)
          const custo = custoExato.toFixed(6, Decimal.ROUND_HALF_UP)
          const precoEmbalagem = custoExato.times(insumo.embalagemQtde.toString()).toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
          if (new Decimal(custo).gte(100_000_000) || precoEmbalagem.gt(100_000_000)) {
            throw new ErroDeNegocio(422, "CUSTO_ACIMA_DO_LIMITE", `${insumo.nome}: custo unitário ou preço equivalente da embalagem acima do limite.`)
          }
          const referencia = {
            embalagemPrecoCentavos: precoEmbalagem.toNumber(),
            custoPorUnidadeBaseCentavos: custo,
          }
          await tx.insumo.update({ where: { id: insumo.id }, data: referencia })
          await tx.insumoPrecoHistorico.create({
            data: { tenantId, ...where, ...referencia, embalagemQtde: insumo.embalagemQtde, unidadeBase: insumo.unidadeBase, origem: "COMPRA" },
          })
          const variacao = variacaoDePreco(insumo.custoPorUnidadeBaseCentavos.toString(), custo)
          if (variacao?.alerta) alertas.push({ nome: insumo.nome, percentual: variacao.percentual })
          if (!insumo.custoPorUnidadeBaseCentavos.eq(custo)) alterados.push(insumo.id)
        }
        const produtosImpactados = alterados.length ? await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, alterados) : []
        await tx.auditLog.create({ data: {
          tenantId, userId, entidade: "Compra", entidadeId: dados.id, acao: "CRIAR",
          depois: { totalCentavos, itens: ids.length, insumosComCustoAtualizado: alterados },
        } })
        const compra = await tx.compra.findFirstOrThrow({ where: { id: dados.id }, select: SELECAO })
        return { compra: resumir(compra), repetida: false, produtosImpactados, alertas }
      }, { isolationLevel: "Serializable", timeout: 30_000 })
    } catch (erro) {
      if (typeof erro !== "object" || !erro || !("code" in erro) || !["P2034", "P2002"].includes(String(erro.code))) throw erro
    }
  }
  throw conflito("COMPRA_CONCORRENTE", "Não foi possível confirmar a compra. Confira o histórico e tente novamente.")
}
