import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import type { CatalogoDeProducao } from "@/lib/domain/explosao-insumos"
import { paraDecimal } from "@/lib/domain/decimal"
import { calcularCompraDoInsumo, calcularMotivoDaCompra, separarCustoDeProducaoEReposicao, type MotivoDaCompra } from "@/lib/domain/lista-compras"
import { podeAcessarProducao, podeVerCusto } from "@/lib/domain/permissoes"
import {
  planejarProducao,
  selecionarPedidosDoPeriodo,
  STATUS_DE_PRODUCAO,
  type PedidoParaProducao,
  type PlanoDeProducao,
} from "@/lib/domain/producao"
import { montarQuadroPorDia, type ColunaDoQuadroDeProducao } from "@/lib/domain/producao-quadro"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, semPermissao } from "@/lib/http/erros"
import type { PeriodoDaRequisicao } from "@/lib/schemas/producao"
import { prismaDoTenant, type PrismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { obterMarcacoesDoPeriodo } from "./marcacoes-producao"
import { obterOrdensDoPeriodo, projetarFichasTecnicas, type FichaTecnicaDoProduto } from "./producao-quadro"

/**
 * Produção planejada e necessidades de insumos (RF-502/503, ADR 0014). Lê só pelo client do tenant,
 * monta os dados das funções puras de `lib/domain` e projeta a resposta por papel (D50).
 */

type UnidadeBase = "G" | "ML" | "UN"

export interface InsumoDoPlano {
  id: string
  nome: string
  tipo: "INGREDIENTE" | "EMBALAGEM" | "OUTRO"
  unidade: UnidadeBase
  categoria: string | null
  fornecedorPadrao: string | null
  saldo: string
  minimo: string
  embalagemQtde: string
  embalagemPrecoCentavos: number
}

export interface PedidoDoPlano {
  id: string
  numero: number
  status: StatusPedido
  dataEntrega: ISODateString
  clienteNome: string | null
  itens: { produtoId: string; quantidade: number }[]
}

export interface PlanoCalculado {
  periodo: PeriodoDaRequisicao
  fuso: string
  estoqueAtivo: boolean
  statusConsiderados: StatusPedido[]
  pedidos: PedidoDoPlano[]
  plano: PlanoDeProducao
  produtos: Map<string, { id: string; nome: string; custoTotalCentavos: number }>
  catalogo: CatalogoDeProducao
  insumos: Map<string, InsumoDoPlano>
}

export type { FichaTecnicaDoProduto } from "./producao-quadro"

/** Necessidade de um insumo já arredondada para embalagens inteiras (campos de custo só para quem pode ver). */
export interface CompraCalculada {
  insumo: InsumoDoPlano
  quantidadeNecessaria: string
  quantidadeAComprar: string
  embalagens: number
  quantidadeComprada: string
  custoEstimadoCentavos: number
  /** #140: motivo da compra e parcelas de quantidade. */
  motivo: MotivoDaCompra
  quantidadeDaProducao: string
  quantidadeDaReposicao: string
}

const soUnicos = (valores: (string | null | undefined)[]): string[] => [...new Set(valores.filter((v): v is string => Boolean(v)))]

function statusDoPeriodo(incluirPendentes: boolean): StatusPedido[] {
  return incluirPendentes ? ["PENDENTE", ...STATUS_DE_PRODUCAO] : [...STATUS_DE_PRODUCAO]
}

async function carregarCatalogo(db: PrismaDoTenant, produtoIds: string[], considerarEstoque: boolean) {
  const produtosDb = await db.produto.findMany({
    where: { id: { in: produtoIds } },
    select: { id: true, nome: true, custoTotalCentavos: true, itens: { select: { insumoId: true, receitaId: true, quantidade: true, unidade: true } } },
  })
  const selecaoDeReceita = {
    id: true,
    nome: true,
    rendimentoQtde: true,
    rendimentoUnidade: true,
    perdaPercent: true,
    itens: { select: { insumoId: true, subReceitaId: true, quantidade: true, unidade: true, quantidadeEhBruta: true } },
  } as const
  const nivel1 = await db.receita.findMany({
    where: { id: { in: soUnicos(produtosDb.flatMap((p) => p.itens.map((i) => i.receitaId))) } },
    select: selecaoDeReceita,
  })
  const conhecidas = new Set(nivel1.map((r) => r.id))
  // Só um nível de sub-receita é carregado: mais fundo é recusado pela função pura (seção 10.4).
  const nivel2 = await db.receita.findMany({
    where: { id: { in: soUnicos(nivel1.flatMap((r) => r.itens.map((i) => i.subReceitaId))).filter((id) => !conhecidas.has(id)) } },
    select: selecaoDeReceita,
  })
  const receitasDb = [...nivel1, ...nivel2]
  const insumosDb = await db.insumo.findMany({
    where: {
      OR: [
        { id: { in: soUnicos([...produtosDb.flatMap((p) => p.itens.map((i) => i.insumoId)), ...receitasDb.flatMap((r) => r.itens.map((i) => i.insumoId))]) } },
        ...(considerarEstoque ? [{ estoque: { is: { qtdeMinima: { gt: 0 } } } }] : []),
      ],
    },
    select: {
      id: true,
      nome: true,
      tipo: true,
      unidadeBase: true,
      fatorCorrecao: true,
      embalagemQtde: true,
      estoque: considerarEstoque ? { select: { qtdeAtual: true, qtdeMinima: true } } : false,
      embalagemPrecoCentavos: true,
      categoria: { select: { nome: true } },
      fornecedorPadrao: { select: { nome: true } },
    },
  })
  const catalogo: CatalogoDeProducao = {
    produtos: new Map(produtosDb.map((p) => [p.id, { id: p.id, nome: p.nome, itens: p.itens }])),
    receitas: new Map(receitasDb.map((r) => [r.id, r])),
    insumos: new Map(insumosDb.map((i) => [i.id, { id: i.id, nome: i.nome, unidadeBase: i.unidadeBase as UnidadeBase, fatorCorrecao: i.fatorCorrecao }])),
  }
  return {
    catalogo,
    produtos: new Map(produtosDb.map((p) => [p.id, { id: p.id, nome: p.nome, custoTotalCentavos: p.custoTotalCentavos.toNumber() }])),
    insumos: new Map<string, InsumoDoPlano>(
      insumosDb.map((i) => [
        i.id,
        {
          id: i.id,
          nome: i.nome,
          tipo: i.tipo,
          unidade: i.unidadeBase as UnidadeBase,
          categoria: i.categoria?.nome ?? null,
          fornecedorPadrao: i.fornecedorPadrao?.nome ?? null,
          saldo: i.estoque?.qtdeAtual.toString() ?? "0",
          minimo: i.estoque?.qtdeMinima.toString() ?? "0",
          embalagemQtde: i.embalagemQtde.toString(),
          embalagemPrecoCentavos: i.embalagemPrecoCentavos,
        },
      ]),
    ),
  }
}

/**
 * Seleciona os pedidos do período (data de calendário `@db.Date`, sem interpretar texto como instante),
 * soma por produto e data e explode os insumos. Pedido nunca é duplicado: uma consulta, itens aninhados.
 */
export async function calcularPlanoDoPeriodo(tenantId: string, periodo: PeriodoDaRequisicao): Promise<PlanoCalculado> {
  const db = prismaDoTenant(tenantId)
  const statusConsiderados = statusDoPeriodo(periodo.incluirPendentes)
  const [tenant, pedidosDb] = await Promise.all([
    db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true, modulos: { where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } } } }),
    db.pedido.findMany({
      where: { dataEntrega: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) }, status: { in: statusConsiderados } },
      select: { id: true, numero: true, status: true, dataEntrega: true, cliente: { select: { nome: true } }, itens: { select: { produtoId: true, quantidade: true } } },
      orderBy: [{ dataEntrega: "asc" }, { numero: "asc" }],
    }),
  ])
  const pedidos: PedidoDoPlano[] = pedidosDb.map((p) => ({
    id: p.id,
    numero: p.numero,
    status: p.status,
    dataEntrega: daDataDoBanco(p.dataEntrega),
    clienteNome: p.cliente?.nome ?? null,
    itens: p.itens,
  }))
  const selecionados = selecionarPedidosDoPeriodo(pedidos, periodo) as PedidoDoPlano[]
  const estoqueAtivo = tenant.modulos.length > 0
  const dados = await carregarCatalogo(db, soUnicos(selecionados.flatMap((p) => p.itens.map((i) => i.produtoId))), estoqueAtivo)
  let plano: PlanoDeProducao
  try {
    plano = planejarProducao(selecionados as PedidoParaProducao[], periodo, dados.catalogo)
  } catch (erro) {
    throw new ErroDeNegocio(422, "FICHA_TECNICA_INVALIDA", erro instanceof Error ? erro.message : "Não foi possível calcular a necessidade.")
  }
  return { periodo, fuso: tenant.timezone, estoqueAtivo, statusConsiderados, pedidos: selecionados, plano, produtos: dados.produtos, catalogo: dados.catalogo, insumos: dados.insumos }
}

/** Embalagens inteiras e custo estimado de cada insumo, ordenados por categoria e nome. */
export function calcularCompras(calculado: PlanoCalculado): CompraCalculada[] {
  const necessidades = new Map(calculado.plano.necessidades.map((item) => [item.insumoId, item.quantidade]))
  // #140: rastreia quais insumos entraram só por reposição do mínimo
  const soReposicao = new Set<string>()
  for (const insumo of calculado.insumos.values()) {
    if (!necessidades.has(insumo.id) && paraDecimal(insumo.minimo, "O estoque mínimo").gt(insumo.saldo)) {
      necessidades.set(insumo.id, paraDecimal(0, "A necessidade"))
      soReposicao.add(insumo.id)
    }
  }
  const compras = Array.from(necessidades, ([insumoId, quantidade]): CompraCalculada => {
    const insumo = calculado.insumos.get(insumoId)
    if (!insumo) throw new ErroDeNegocio(422, "FICHA_TECNICA_INVALIDA", "Um insumo da ficha técnica não foi encontrado.")
    const compra = calcularCompraDoInsumo(quantidade, { quantidade: insumo.embalagemQtde, precoCentavos: insumo.embalagemPrecoCentavos }, insumo.saldo, insumo.minimo)
    const { motivo, quantidadeDaProducao, quantidadeDaReposicao } = calcularMotivoDaCompra(quantidade, insumo.saldo, insumo.minimo, soReposicao.has(insumoId))
    return {
      insumo,
      quantidadeNecessaria: quantidade.toString(),
      quantidadeAComprar: compra.quantidadeAComprar.toString(),
      embalagens: compra.embalagens,
      quantidadeComprada: compra.quantidadeComprada.toString(),
      custoEstimadoCentavos: compra.custoEstimadoCentavos,
      motivo,
      quantidadeDaProducao,
      quantidadeDaReposicao,
    }
  })
  const texto = (v: string | null) => v ?? "\uffff"
  return compras.sort(
    (a, b) => texto(a.insumo.categoria).localeCompare(texto(b.insumo.categoria), "pt-BR") || a.insumo.nome.localeCompare(b.insumo.nome, "pt-BR"),
  )
}

/** Lança 403 para quem não acessa produção e compras; devolve se o papel pode ver custos (D50). */
export function exigirAcessoAProducao(papel: PapelMembro): boolean {
  if (!podeAcessarProducao(papel)) throw semPermissao()
  return podeVerCusto(papel)
}

function criterios(calculado: PlanoCalculado) {
  return {
    de: calculado.periodo.de,
    ate: calculado.periodo.ate,
    incluirPendentes: calculado.periodo.incluirPendentes,
    statusConsiderados: calculado.statusConsiderados,
    fusoHorario: calculado.fuso,
    observacao: "Necessidade planejada a partir dos pedidos do período; não é quantidade produzida.",
  }
}

/** Total planejado por produto e data. Custos só para Dono e Gerente (D50). */
export function projetarProducao(calculado: PlanoCalculado, verCusto: boolean) {
  const produtos = calculado.plano.totaisPorProduto.map((total) => {
    const produto = calculado.produtos.get(total.produtoId)
    const base = { produtoId: total.produtoId, nome: produto?.nome ?? "Produto", quantidade: total.quantidade, porData: total.porData }
    return verCusto ? { ...base, custoEstimadoCentavos: Math.round(total.quantidade * (produto?.custoTotalCentavos ?? 0)) } : base
  })
  const resumo = { pedidos: calculado.pedidos.length, unidades: produtos.reduce((soma, p) => soma + p.quantidade, 0) }
  return {
    criterios: criterios(calculado),
    resumo: verCusto
      ? { ...resumo, custoEstimadoCentavos: produtos.reduce((soma, p) => soma + ("custoEstimadoCentavos" in p ? p.custoEstimadoCentavos : 0), 0) }
      : resumo,
    produtos,
  }
}

/** Insumos, embalagens a comprar e (Dono/Gerente) custo estimado. */
export function projetarNecessidades(calculado: PlanoCalculado, verCusto: boolean) {
  const compras = calcularCompras(calculado)
  const necessidades = compras.map((c) => {
    const base = {
      insumoId: c.insumo.id,
      nome: c.insumo.nome,
      tipo: c.insumo.tipo,
      categoria: c.insumo.categoria,
      fornecedorPadrao: c.insumo.fornecedorPadrao,
      unidade: c.insumo.unidade,
      quantidadeNecessaria: Number(c.quantidadeNecessaria),
      quantidadeEmEstoque: Number(c.insumo.saldo),
      quantidadeAComprar: Number(c.quantidadeAComprar),
      embalagem: { quantidade: Number(c.insumo.embalagemQtde) },
      embalagens: c.embalagens,
      quantidadeComprada: Number(c.quantidadeComprada),
      motivo: c.motivo,
      quantidadeDaProducao: Number(c.quantidadeDaProducao),
      quantidadeDaReposicao: Number(c.quantidadeDaReposicao),
    }
    return verCusto
      ? { ...base, embalagem: { ...base.embalagem, precoCentavos: c.insumo.embalagemPrecoCentavos }, custoEstimadoCentavos: c.custoEstimadoCentavos }
      : base
  })
  if (verCusto) {
    const total = compras.reduce((soma, c) => soma + c.custoEstimadoCentavos, 0)
    const { custoDaProducao, custoDaReposicao } = separarCustoDeProducaoEReposicao(compras)
    return { criterios: criterios(calculado), necessidades, custoEstimadoCentavos: total, custoDaProducaoCentavos: custoDaProducao, custoDaReposicaoCentavos: custoDaReposicao }
  }
  return { criterios: criterios(calculado), necessidades }
}

/** GET /api/v1/producao: necessidade planejada por produto e data. */
export async function obterProducaoDoPeriodo(tenantId: string, papel: PapelMembro, periodo: PeriodoDaRequisicao) {
  const verCusto = exigirAcessoAProducao(papel)
  return projetarProducao(await calcularPlanoDoPeriodo(tenantId, periodo), verCusto)
}

/** GET /api/v1/producao/necessidades: necessidade bruta por insumo e embalagens. */
export async function obterNecessidadesDoPeriodo(tenantId: string, papel: PapelMembro, periodo: PeriodoDaRequisicao) {
  const verCusto = exigirAcessoAProducao(papel)
  return projetarNecessidades(await calcularPlanoDoPeriodo(tenantId, periodo), verCusto)
}

/** Produção planejada, quadro por dia, fichas técnicas e necessidades do período, para a tela de produção. */
export async function obterProducaoCompleta(
  tenantId: string,
  papel: PapelMembro,
  periodo: PeriodoDaRequisicao,
  hoje?: ISODateString,
): Promise<{
  producao: ReturnType<typeof projetarProducao>
  necessidades: ReturnType<typeof projetarNecessidades>
  quadro: ColunaDoQuadroDeProducao[]
  fichasTecnicas: Record<string, FichaTecnicaDoProduto>
}> {
  const verCusto = exigirAcessoAProducao(papel)
  const calculado = await calcularPlanoDoPeriodo(tenantId, periodo)
  const ordensPorData = calculado.estoqueAtivo ? await obterOrdensDoPeriodo(tenantId, periodo) : undefined
  const marcacoesPorData = calculado.estoqueAtivo ? undefined : await obterMarcacoesDoPeriodo(tenantId, periodo)
  const dataHoje = hoje ?? hojeNoFuso(calculado.fuso)
  return {
    producao: projetarProducao(calculado, verCusto),
    necessidades: projetarNecessidades(calculado, verCusto),
    quadro: montarQuadroPorDia({
      periodo,
      hoje: dataHoje,
      pedidos: calculado.pedidos,
      produtos: calculado.produtos,
      ordensPorData,
      marcacoesPorData,
      verCusto,
    }),
    fichasTecnicas: projetarFichasTecnicas(calculado),
  }
}
