import type { z } from "zod"
import { conferirLinha } from "@/lib/domain/recebimento-compra"
import { movimentarLotes } from "./lotes-estoque"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import Decimal from "decimal.js"
import type { Prisma } from "@/lib/generated/prisma/client"
import { daDataDoBanco, paraDataDoBanco } from "@/lib/domain/datas"
import { LIMITE_ESTOQUE } from "@/lib/domain/estoque-insumo"
import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { esquemaCompra, type DadosCompra, type DadosRecebimento, type esquemaOrigemLista } from "@/lib/schemas/compra"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import { recalcularCascata } from "./cascata"

const SELECAO = {
  id: true, data: true, totalCentavos: true, observacoes: true, fornecedorId: true, listaComprasId: true,
  status: true, totalRecebidoCentavos: true, recebidoEm: true, recebidoPorUserId: true,
  fornecedor: { select: { nome: true } },
  itens: { select: {
    id: true, unidadeBase: true, quantidadeRecebida: true, precoRecebidoCentavos: true, motivoDivergencia: true,
    validadeRecebida: true, codigoLoteRecebido: true,
    insumoId: true, validade: true, codigoLote: true, quantidade: true, precoTotalCentavos: true, atualizaCusto: true,
    insumo: { select: { nome: true, unidadeBase: true } },
  } },
} as const

function resumir(compra: Prisma.CompraGetPayload<{ select: typeof SELECAO }>) {
  return { ...compra, recebidoEm: compra.recebidoEm?.toISOString() ?? null, data: daDataDoBanco(compra.data), itens: compra.itens.map((item) => ({
    ...item, quantidadeRecebida: item.quantidadeRecebida?.toString() ?? null,
    validadeRecebida: item.validadeRecebida && daDataDoBanco(item.validadeRecebida), validade: item.validade && daDataDoBanco(item.validade), quantidade: item.quantidade.toString(),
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

export async function registrarCompra(
  tenantId: string,
  userId: string,
  entrada: DadosCompra | ((tx: TransacaoDoTenant) => Promise<DadosCompra>),
  receberAoRegistrar = false,
) {
  return transacaoDeCompra(tenantId, async (tx) => {
    const dados = typeof entrada === "function" ? await entrada(tx) : entrada
    const totalCentavos = dados.itens.reduce((total, item) => total + item.precoTotalCentavos, 0)
    if (totalCentavos > 2_147_483_647) throw new ErroDeNegocio(422, "TOTAL_ACIMA_DO_LIMITE", "O total da compra ultrapassa o limite.")
    const ids = dados.itens.map((item) => item.insumoId)
    const dadosOrdenados = [...dados.itens].sort((a, b) => a.insumoId.localeCompare(b.insumoId))
    const anterior = await tx.compra.findFirst({ where: { id: dados.id }, select: SELECAO })
    if (anterior) {
      const igual = daDataDoBanco(anterior.data) === dados.data && anterior.fornecedorId === dados.fornecedorId
        && anterior.listaComprasId === (dados.listaComprasId ?? null)
        && (anterior.observacoes ?? "") === dados.observacoes && anterior.itens.length === dados.itens.length
        && anterior.itens.every((i) => dados.itens.some((d) => i.insumoId === d.insumoId && i.unidadeBase === d.unidadeBase && i.quantidade.eq(d.quantidade)
          && i.precoTotalCentavos === d.precoTotalCentavos && i.atualizaCusto === d.atualizaCusto && (i.validade ? daDataDoBanco(i.validade) : undefined) === d.validade
          && (i.codigoLote ?? undefined) === d.codigoLote))
      if (!igual) throw conflito("COMPRA_JA_REGISTRADA", "Esta solicitação já registrou uma compra com outros dados.")
      return { compra: resumir(anterior), repetida: true, produtosImpactados: [], alertas: [] }
    }
    if (dados.fornecedorId && !await tx.fornecedor.findFirst({ where: { id: dados.fornecedorId, ativo: true }, select: { id: true } })) {
      throw naoEncontrado("Fornecedor ativo")
    }
    if (dados.listaComprasId && !await tx.listaCompras.findFirst({ where: { id: dados.listaComprasId }, select: { id: true } })) {
      throw naoEncontrado("Lista de compras")
    }
    const insumos = await tx.insumo.findMany({
      where: { id: { in: ids }, ativo: true },
      select: { id: true, nome: true, unidadeBase: true },
    })
    if (insumos.length !== ids.length) throw naoEncontrado("Um ou mais insumos ativos")
    const porId = new Map(insumos.map((insumo) => [insumo.id, insumo]))
    await tx.compra.create({ data: {
      id: dados.id, tenantId, fornecedorId: dados.fornecedorId, data: paraDataDoBanco(dados.data),
      listaComprasId: dados.listaComprasId, totalCentavos, observacoes: dados.observacoes || null,
    } })
    for (const item of dadosOrdenados) {
      const insumo = porId.get(item.insumoId)!
      if (item.unidadeBase !== insumo.unidadeBase) throw conflito("UNIDADE_DESATUALIZADA", `${insumo.nome}: confira a unidade atual e refaça a linha.`)
      const quantidade = new Decimal(item.quantidade)
      if (insumo.unidadeBase === "UN" && !quantidade.isInteger()) {
        throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", `${insumo.nome}: informe um número inteiro de unidades.`)
      }
      await tx.compraItem.create({ data: {
        tenantId, compraId: dados.id, insumoId: item.insumoId, unidadeBase: item.unidadeBase, quantidade: item.quantidade,
        precoTotalCentavos: item.precoTotalCentavos, atualizaCusto: item.atualizaCusto,
        validade: item.validade && paraDataDoBanco(item.validade), codigoLote: item.codigoLote,
      } })
    }
    await tx.auditLog.create({ data: {
      tenantId, userId, entidade: "Compra", entidadeId: dados.id, acao: "CRIAR",
      depois: { status: "LANCADA", totalCentavos, itens: ids.length },
    } })
    const compra = await tx.compra.findFirstOrThrow({ where: { id: dados.id }, select: SELECAO })
    if (receberAoRegistrar) {
      return receberNaTransacao(tx, tenantId, userId, compra, { itens: dados.itens.map((item) => ({
        insumoId: item.insumoId, quantidadeRecebida: item.quantidade, precoRecebidoCentavos: item.precoTotalCentavos,
        motivoDivergencia: "", codigoLote: item.codigoLote, validade: item.validade,
      })) })
    }
    return { compra: resumir(compra), repetida: false, produtosImpactados: [], alertas: [] }
  })
}

async function transacaoDeCompra<T>(tenantId: string, operacao: (tx: TransacaoDoTenant) => Promise<T>) {
  const db = prismaDoTenant(tenantId)
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      return await db.$transaction(operacao, { isolationLevel: "Serializable", timeout: 30_000 })
    } catch (erro) {
      if (typeof erro !== "object" || !erro || !("code" in erro) || !["P2034", "P2002"].includes(String(erro.code))) throw erro
    }
  }
  throw conflito("COMPRA_CONCORRENTE", "Não foi possível confirmar a compra. Confira o histórico e tente novamente.")
}

type CompraSelecionada = Prisma.CompraGetPayload<{ select: typeof SELECAO }>

async function buscarCompra(tx: TransacaoDoTenant, id: string) {
  const compra = await tx.compra.findFirst({ where: { id }, select: SELECAO })
  if (!compra) throw naoEncontrado("Compra")
  return compra
}

export async function obterCompra(tenantId: string, id: string) {
  return resumir(await buscarCompra(prismaDoTenant(tenantId), id))
}

export async function registrarCompraDaLista(tenantId: string, userId: string, dados: z.infer<typeof esquemaOrigemLista>) {
  return registrarCompra(tenantId, userId, async (tx) => {
    const lista = await tx.listaCompras.findFirst({ where: { id: dados.listaComprasId }, select: { id: true } })
    if (!lista) throw naoEncontrado("Lista de compras")
    const itens = await tx.listaComprasItem.findMany({
      where: { listaId: lista.id, id: { in: dados.itensDaLista }, embalagensComprar: { gt: 0 } },
    })
    if (itens.length !== dados.itensDaLista.length) throw naoEncontrado("Item da lista de compras")
    const compra = esquemaCompra.parse({
      id: dados.id, data: dados.data, fornecedorId: null, observacoes: "",
      itens: itens.map((item) => ({
        insumoId: item.insumoId, unidadeBase: item.unidade,
        quantidade: new Decimal(item.embalagemQtdeSnapshot.toString()).times(item.embalagensComprar).toFixed(3),
        precoTotalCentavos: item.custoEstimadoCentavos, atualizaCusto: dados.atualizaCusto,
      })),
    })
    return { ...compra, listaComprasId: lista.id }
  })
}

export async function cancelarCompra(tenantId: string, userId: string, id: string) {
  return transacaoDeCompra(tenantId, async (tx) => {
    const compra = await buscarCompra(tx, id)
    if (compra.status === "CANCELADA") return resumir(compra)
    if (compra.status !== "LANCADA") throw conflito("COMPRA_ENCERRADA", "A compra já foi recebida.")
    await tx.compra.update({ where: { id }, data: { status: "CANCELADA" } })
    await tx.auditLog.create({ data: { tenantId, userId, entidade: "Compra", entidadeId: id, acao: "CANCELAR", depois: { status: "CANCELADA" } } })
    return resumir(await buscarCompra(tx, id))
  })
}

export async function receberCompra(tenantId: string, userId: string, id: string, dados: DadosRecebimento) {
  return transacaoDeCompra(tenantId, async (tx) =>
    receberNaTransacao(tx, tenantId, userId, await buscarCompra(tx, id), dados),
  )
}

async function receberNaTransacao(tx: TransacaoDoTenant, tenantId: string, userId: string, compra: CompraSelecionada, dados: DadosRecebimento) {
  if (compra.status === "CANCELADA") throw conflito("COMPRA_CANCELADA", "A compra está cancelada.")
  const porInsumo = new Map(dados.itens.map((item) => [
    item.insumoId,
    Number(item.quantidadeRecebida) === 0 ? { ...item, validade: undefined, codigoLote: undefined } : item,
  ]))
  if (dados.itens.length !== compra.itens.length || compra.itens.some((item) => !porInsumo.has(item.insumoId))) {
    throw conflito("ITENS_DA_COMPRA", "Confira todos os itens desta compra.")
  }
  if (compra.status !== "LANCADA") {
    const igual = compra.itens.every((esperado) => {
      const item = porInsumo.get(esperado.insumoId)!
      const diverge = !esperado.quantidade.eq(item.quantidadeRecebida) || esperado.precoTotalCentavos !== item.precoRecebidoCentavos
      return esperado.quantidadeRecebida?.eq(item.quantidadeRecebida) && esperado.precoRecebidoCentavos === item.precoRecebidoCentavos
        && esperado.motivoDivergencia === (diverge ? item.motivoDivergencia : null)
        && (esperado.codigoLoteRecebido ?? undefined) === item.codigoLote
        && (esperado.validadeRecebida ? daDataDoBanco(esperado.validadeRecebida) : undefined) === item.validade
    })
    if (!igual) throw conflito("COMPRA_ENCERRADA", "A compra já foi recebida com outros dados.")
    return { compra: resumir(compra), repetida: true, produtosImpactados: [], alertas: [] }
  }
  const conferidos = compra.itens.map((esperado) => {
    const item = porInsumo.get(esperado.insumoId)!
    const quantidade = new Decimal(item.quantidadeRecebida)
    const motivo = conferirLinha({ nome: esperado.insumo.nome, unidadeBase: esperado.unidadeBase, quantidade: esperado.quantidade.toString(), precoTotalCentavos: esperado.precoTotalCentavos }, item)
    return { esperado, item, quantidade, motivo }
  })
  const totalRecebidoCentavos = dados.itens.reduce((total, item) => total + item.precoRecebidoCentavos, 0)
  if (totalRecebidoCentavos > 2_147_483_647) throw new ErroDeNegocio(422, "TOTAL_ACIMA_DO_LIMITE", "O total recebido ultrapassa o limite.")
  const status = conferidos.some(({ motivo }) => motivo) ? "DIVERGENTE" : "RECEBIDA"
  await tx.compra.update({ where: { id: compra.id }, data: { status, totalRecebidoCentavos, recebidoEm: new Date(), recebidoPorUserId: userId } })
  const alterados: string[] = []
  const alertas: { nome: string; percentual: number }[] = []
  for (const { esperado, item, quantidade, motivo } of conferidos.sort((a, b) => a.item.insumoId.localeCompare(b.item.insumoId))) {
    await tx.compraItem.updateMany({ where: { id: esperado.id, compraId: compra.id }, data: {
      quantidadeRecebida: quantidade.toFixed(3), precoRecebidoCentavos: item.precoRecebidoCentavos,
      motivoDivergencia: motivo, codigoLoteRecebido: item.codigoLote, validadeRecebida: item.validade && paraDataDoBanco(item.validade),
    } })
    if (quantidade.isZero()) continue
    const insumo = await tx.insumo.findFirst({ where: { id: item.insumoId, ativo: true }, select: {
      id: true, nome: true, unidadeBase: true, embalagemQtde: true, exigeValidade: true, custoPorUnidadeBaseCentavos: true,
    } })
    if (!insumo) throw naoEncontrado("Insumo ativo")
    if (insumo.unidadeBase !== esperado.unidadeBase) {
      throw conflito("UNIDADE_DESATUALIZADA", `${insumo.nome}: a unidade mudou desde o lançamento. Cancele e lance a compra novamente.`)
    }
    const where = { insumoId: insumo.id }
    const saldo = await tx.estoqueInsumo.findUnique({ where, select: { qtdeAtual: true } })
    const saldoAnterior = saldo?.qtdeAtual.toString() ?? "0"
    const saldoAtual = new Decimal(saldoAnterior).plus(quantidade)
    if (saldoAtual.gt(LIMITE_ESTOQUE)) throw conflito("SALDO_ACIMA_DO_LIMITE", `${insumo.nome}: o saldo ultrapassa o limite.`)
    const qtdeAtual = saldoAtual.toFixed(3)
    await tx.estoqueInsumo.upsert({ where, create: { tenantId, ...where, qtdeAtual }, update: { qtdeAtual } })
    await movimentarLotes(tx, {
      tenantId, userId, ...where, compraId: compra.id, tipoItem: "INSUMO", tipo: "ENTRADA", motivo: "Recebimento de compra",
    }, saldoAnterior, qtdeAtual, { ...item, compraItemId: esperado.id, exigeValidade: insumo.exigeValidade })
    if (!esperado.atualizaCusto) continue
    const custoExato = new Decimal(item.precoRecebidoCentavos).div(quantidade)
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
    tenantId, userId, entidade: "Compra", entidadeId: compra.id, acao: "ATUALIZAR",
    depois: { status, totalRecebidoCentavos, insumosComCustoAtualizado: alterados },
  } })
  return { compra: resumir(await buscarCompra(tx, compra.id)), repetida: false, produtosImpactados, alertas }
}
