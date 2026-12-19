import type { UnidadeDaLista } from "@/lib/domain/lista-compras-texto"
import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosGerarListaCompras, DadosMarcarComprados } from "@/lib/schemas/lista-compras"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { calcularCompras, calcularPlanoDoPeriodo, exigirAcessoAProducao as exigirAcesso } from "@/lib/services/producao"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

/**
 * Lista de compras versionada (RF-504, D49, ADR 0014/0015). A geração congela pedidos, quantidades,
 * embalagem, preço e custo; ler ou marcar "comprado" nunca recalcula nada. A mesma projeção por papel
 * (D50) alimenta API, tela, texto e PDF: Cozinha nunca recebe campos de custo.
 */

export interface Ator {
  userId: string
  papel: PapelMembro
}

const dataBr = (iso: string) => iso.split("-").reverse().join("/")

function titulo(de: ISODateString, ate: ISODateString): string {
  return de === ate ? `Compras para ${dataBr(de)}` : `Compras de ${dataBr(de)} a ${dataBr(ate)}`
}

function erroDeConcorrencia() {
  return new ErroDeNegocio(409, "LISTA_EM_GERACAO", "Outra lista foi gerada ao mesmo tempo. Tente de novo.")
}

function ehConflitoDeUnico(erro: unknown): boolean {
  return typeof erro === "object" && erro !== null && "code" in erro && (erro as { code: unknown }).code === "P2002"
}

type DbDoTenant = ReturnType<typeof prismaDoTenant>

async function ultimaVersao(db: DbDoTenant, de: ISODateString, ate: ISODateString, incluirPendentes: boolean) {
  return db.listaCompras.findFirst({
    where: { periodoDe: paraDataDoBanco(de), periodoAte: paraDataDoBanco(ate), incluirPendentes },
    orderBy: { versao: "desc" },
    select: { id: true },
  })
}

type OpcoesGerarLista = { canal?: "PAINEL" | "ASSISTENTE" }

async function criarVersao(tenantId: string, ator: Ator, dados: DadosGerarListaCompras, opcoes: OpcoesGerarLista): Promise<{ id: string; criada: boolean }> {
  const calculado = await calcularPlanoDoPeriodo(tenantId, dados)
  const compras = calcularCompras(calculado)
  if (compras.length === 0) {
    throw new ErroDeNegocio(
      422,
      "SEM_NECESSIDADE",
      "Não há necessidade de insumos neste período. Confirme pedidos com entrega no período e tente de novo.",
    )
  }
  const custoEstimadoCentavos = compras.reduce((soma, c) => soma + c.custoEstimadoCentavos, 0)
  const pedidosSnapshot = calculado.pedidos.map((p) => ({ id: p.id, numero: p.numero, status: p.status, dataEntrega: p.dataEntrega, itens: p.itens }))
  const db = prismaDoTenant(tenantId)
  const resultado = await db.$transaction(async (tx) => {
    // Serializa a geração do mesmo período e critério: duas aberturas simultâneas não criam duas versões.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`lista-compras:${tenantId}:${dados.de}:${dados.ate}:${dados.incluirPendentes}`}))`
    const anterior = await tx.listaCompras.findFirst({
      where: { periodoDe: paraDataDoBanco(dados.de), periodoAte: paraDataDoBanco(dados.ate), incluirPendentes: dados.incluirPendentes },
      orderBy: { versao: "desc" },
      select: { id: true, versao: true },
    })
    if (anterior && !dados.novaVersao) return { id: anterior.id, criada: false }
    const lista = await tx.listaCompras.create({
      data: {
        tenantId,
        titulo: titulo(dados.de, dados.ate),
        periodoDe: paraDataDoBanco(dados.de),
        periodoAte: paraDataDoBanco(dados.ate),
        incluirPendentes: dados.incluirPendentes,
        versao: (anterior?.versao ?? 0) + 1,
        custoEstimadoCentavos,
        status: compras.every((item) => item.embalagens === 0) ? "CONCLUIDA" : "RASCUNHO",
        pedidosSnapshot,
      },
      select: { id: true },
    })
    await tx.listaComprasItem.createMany({
      data: compras.map((c) => ({
        tenantId,
        listaId: lista.id,
        insumoId: c.insumo.id,
        unidade: c.insumo.unidade,
        qtdeNecessaria: c.quantidadeNecessaria,
        qtdeEmEstoque: c.insumo.saldo,
        qtdeComprar: c.quantidadeAComprar,
        embalagemQtdeSnapshot: c.insumo.embalagemQtde,
        embalagemPrecoCentavosSnapshot: c.insumo.embalagemPrecoCentavos,
        embalagensComprar: c.embalagens,
        custoEstimadoCentavos: c.custoEstimadoCentavos,
        nomeSnapshot: c.insumo.nome,
        categoriaSnapshot: c.insumo.categoria,
        fornecedorSnapshot: c.insumo.fornecedorPadrao,
      })),
    })
    return { id: lista.id, criada: true }
  })
  if (resultado.criada) {
    await registrarAuditoria({
      tenantId,
      userId: ator.userId,
      entidade: "ListaCompras",
      acao: "CRIAR",
      entidadeId: resultado.id,
      depois: { eventoProduto: "lista_compras_gerada", canal: opcoes.canal ?? "PAINEL", de: dados.de, ate: dados.ate, incluirPendentes: dados.incluirPendentes, itens: compras.length },
    })
  }
  return resultado
}

/** Abre a lista do período sem criar versão nova. Usado pelo MCP somente leitura. */
export async function abrirListaExistente(
  tenantId: string,
  ator: Ator,
  dados: Pick<DadosGerarListaCompras, "de" | "ate" | "incluirPendentes">,
) {
  exigirAcesso(ator.papel)
  const existente = await ultimaVersao(prismaDoTenant(tenantId), dados.de, dados.ate, dados.incluirPendentes)
  if (!existente) return null
  return obterLista(tenantId, ator.papel, existente.id)
}

/**
 * POST: abre a versão mais recente do período e dos critérios; só cria se não houver ou se
 * `novaVersao` for explícito. Versões anteriores e suas marcações permanecem.
 */
export async function gerarOuAbrirLista(tenantId: string, ator: Ator, dados: DadosGerarListaCompras, opcoes: OpcoesGerarLista = {}) {
  exigirAcesso(ator.papel)
  const db = prismaDoTenant(tenantId)
  if (!dados.novaVersao) {
    const existente = await ultimaVersao(db, dados.de, dados.ate, dados.incluirPendentes)
    if (existente) return { criada: false, lista: await obterLista(tenantId, ator.papel, existente.id) }
  }
  try {
    const { id, criada } = await criarVersao(tenantId, ator, dados, opcoes)
    return { criada, lista: await obterLista(tenantId, ator.papel, id) }
  } catch (erro) {
    if (!ehConflitoDeUnico(erro)) throw erro
    if (dados.novaVersao) throw erroDeConcorrencia()
    // Duas aberturas ao mesmo tempo: a perdedora devolve a lista que a outra acabou de criar.
    const existente = await ultimaVersao(db, dados.de, dados.ate, dados.incluirPendentes)
    if (!existente) throw erroDeConcorrencia()
    return { criada: false, lista: await obterLista(tenantId, ator.papel, existente.id) }
  }
}

const comNulosPorUltimo = (valor: string | null) => valor ?? "\uffff"

/** Lê o snapshot persistido e o projeta por papel. Nunca recalcula receita, preço ou pedido. */
export async function obterLista(tenantId: string, papel: PapelMembro, id: string) {
  const verCusto = exigirAcesso(papel)
  const db = prismaDoTenant(tenantId)
  const lista = await db.listaCompras.findFirst({ where: { id }, include: { itens: true } })
  if (!lista) throw naoEncontrado("Lista de compras")
  const versoes = await db.listaCompras.findMany({
    where: { periodoDe: lista.periodoDe, periodoAte: lista.periodoAte, incluirPendentes: lista.incluirPendentes },
    orderBy: { versao: "desc" },
    select: { id: true, versao: true, createdAt: true },
  })
  const itens = [...lista.itens]
    .sort(
      (a, b) =>
        comNulosPorUltimo(a.categoriaSnapshot).localeCompare(comNulosPorUltimo(b.categoriaSnapshot), "pt-BR") ||
        a.nomeSnapshot.localeCompare(b.nomeSnapshot, "pt-BR"),
    )
    .map((item) => {
      const base = {
        id: item.id,
        insumoId: item.insumoId,
        nome: item.nomeSnapshot,
        categoria: item.categoriaSnapshot,
        fornecedorPadrao: item.fornecedorSnapshot,
        // O snapshot é sempre gravado na unidade base do insumo (G, ML ou UN).
        unidade: item.unidade as UnidadeDaLista,
        quantidadeNecessaria: item.qtdeNecessaria.toNumber(),
        quantidadeEmEstoque: item.qtdeEmEstoque.toNumber(),
        quantidadeAComprar: item.qtdeComprar.toNumber(),
        embalagem: { quantidade: item.embalagemQtdeSnapshot.toNumber() },
        embalagens: item.embalagensComprar,
        comprado: item.comprado,
      }
      return verCusto
        ? { ...base, embalagem: { ...base.embalagem, precoCentavos: item.embalagemPrecoCentavosSnapshot }, custoEstimadoCentavos: item.custoEstimadoCentavos }
        : base
    })
  const pedidos = (lista.pedidosSnapshot as { numero: number }[]).map((p) => p.numero).sort((a, b) => a - b)
  const aComprar = itens.filter((item) => item.embalagens > 0)
  const resumo = { itens: aComprar.length, comprados: aComprar.filter((i) => i.comprado).length }
  const base = {
    id: lista.id,
    titulo: lista.titulo,
    versao: lista.versao,
    status: lista.status,
    geradaEm: lista.createdAt.toISOString(),
    periodo: { de: daDataDoBanco(lista.periodoDe), ate: daDataDoBanco(lista.periodoAte) },
    incluirPendentes: lista.incluirPendentes,
    pedidos: { quantidade: pedidos.length, numeros: pedidos },
    versoes: versoes.map((v) => ({ id: v.id, versao: v.versao, geradaEm: v.createdAt.toISOString() })),
    itens,
    resumo,
    observacao: "Necessidade planejada na data da geração; mudanças posteriores em pedidos, receitas ou preços não alteram esta lista.",
  }
  return verCusto ? { ...base, custoEstimadoCentavos: lista.custoEstimadoCentavos } : base
}

export type ListaDeCompras = Awaited<ReturnType<typeof obterLista>>

/** PUT: altera apenas `comprado` (e o status derivado da lista). Quantidades e custos ficam intactos. */
export async function marcarComprados(tenantId: string, ator: Ator, id: string, dados: DadosMarcarComprados) {
  const db = prismaDoTenant(tenantId)
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      await db.$transaction((tx) => marcarCompradosNaTransacao(tx, ator, id, dados), { isolationLevel: "Serializable" })
      return obterLista(tenantId, ator.papel, id)
    } catch (erro) {
      if (!erro || typeof erro !== "object" || !("code" in erro) || erro.code !== "P2034") throw erro
    }
  }
  throw erroDeConcorrencia()
}

export async function marcarCompradosNaTransacao(tx: TransacaoDoTenant, ator: Ator, id: string, dados: DadosMarcarComprados) {
  exigirAcesso(ator.papel)
  if (!(await tx.listaCompras.findFirst({ where: { id }, select: { id: true } }))) throw naoEncontrado("Lista de compras")
  const itensDaLista = await tx.listaComprasItem.findMany({ where: { listaId: id }, select: { id: true, embalagensComprar: true } })
  const existentes = new Set(itensDaLista.map((i) => i.id))
  const desconhecido = dados.itens.find((i) => !existentes.has(i.id))
  if (desconhecido) throw new ErroDeNegocio(422, "ITEM_DE_OUTRA_LISTA", "Um dos itens não pertence a esta lista de compras.")
  const cobertos = new Set(itensDaLista.filter((item) => item.embalagensComprar === 0).map((item) => item.id))
  if (dados.itens.some((item) => cobertos.has(item.id))) {
    throw new ErroDeNegocio(422, "ITEM_SEM_COMPRA", "Esse insumo já está coberto pelo estoque registrado na lista.")
  }
  // Se o mesmo item vier repetido, vale a última marcação.
  const ultimo = new Map(dados.itens.map((i) => [i.id, i.comprado]))
  const idsComprados = [...ultimo].filter(([, comprado]) => comprado).map(([itemId]) => itemId)
  const idsPendentes = [...ultimo].filter(([, comprado]) => !comprado).map(([itemId]) => itemId)
  if (idsComprados.length) await tx.listaComprasItem.updateMany({ where: { listaId: id, id: { in: idsComprados } }, data: { comprado: true } })
  if (idsPendentes.length) await tx.listaComprasItem.updateMany({ where: { listaId: id, id: { in: idsPendentes } }, data: { comprado: false } })
  const [total, comprados] = await Promise.all([
    tx.listaComprasItem.count({ where: { listaId: id, embalagensComprar: { gt: 0 } } }),
    tx.listaComprasItem.count({ where: { listaId: id, comprado: true, embalagensComprar: { gt: 0 } } }),
  ])
  const status = comprados === 0 ? "RASCUNHO" : comprados === total ? "CONCLUIDA" : "EM_ANDAMENTO"
  await tx.listaCompras.updateMany({ where: { id }, data: { status } })
}
