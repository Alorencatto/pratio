/* eslint-disable max-lines -- Hoje agrega divergência e avisos de estoque do lote #196–#197 */
import { daDataDoBanco, paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"
import { MOTIVO_SALDO_NAO_REGISTRADO } from "@/lib/domain/divergencia-estoque"
import type { MotivoDaCompra } from "@/lib/domain/lista-compras"
import type { UnidadeDaLista } from "@/lib/domain/lista-compras-texto"
import { podeAcessarProducao, podeVerCusto } from "@/lib/domain/permissoes"
import { planejarProducao } from "@/lib/domain/producao"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { obterMarcacoesDoPeriodo } from "./marcacoes-producao"
import { listarPendenciasDeHoje, type PendenciaNutricional } from "./pendencias-nutricionais"
import { calcularPlanoDoPeriodo, projetarNecessidades, projetarProducao, type PlanoCalculado } from "./producao"

/**
 * Painel "Hoje" (RF-501): o que produzir, comprar, entregar e receber numa data do fuso do negócio.
 * A resposta é projetada por papel antes de sair do servidor (D50): a Cozinha nunca recebe custo ou
 * valores financeiros; o Entregador só vê as entregas; o Atendente não vê produção nem compras.
 */

const STATUS_ABERTOS: StatusPedido[] = ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA"]
const LIMITE_DE_ACOES = 20
const LIMITE_DE_COMPRAS = 8

const PAPEIS_FINANCEIROS: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]

export type DadosDoAlertaDeInflacao = {
  insumos: Array<{ insumoId: string; nome: string; percentual: number }>
  produtos: Array<{
    id: string
    nome: string
    lucroAntesCentavos: number
    lucroDepoisCentavos: number
    diferencaLucroCentavos: number
    margemAntesPercent: number
    margemDepoisPercent: number
    diferencaMargemPontosPercentuais: number
    /** Snapshot no momento do alerta; alertas antigos podem não ter. */
    precoAtualCentavos?: number
    precoSugeridoCentavos?: number
    precoManual?: boolean
  }>
}

export interface PedidoDoDia {
  id: string
  numero: number
  cliente: string
  status: StatusPedido
  tipoEntrega: "RETIRADA" | "ENTREGA"
  janela: string | null
  janelaInicio: string | null
  janelaFim: string | null
}

export interface PedidoQueExigeAcao {
  id: string
  numero: number
  cliente: string
  motivo: string
  dataEntrega: ISODateString
}

export interface PainelDeProducao {
  produtos: {
    produtoId: string
    nome: string
    quantidade: number
    /** RF-509: quantidade marcada como produzida (só sem Estoque). */
    quantidadeProduzida?: number
  }[]
  unidades: number
  compras: { insumoId: string; nome: string; unidade: UnidadeDaLista; quantidadeNecessaria: number; motivo: MotivoDaCompra | null; embalagens: number; embalagemQuantidade: number }[]
  totalDeInsumos: number
  /** Só Dono e Gerente. */
  custoEstimadoCentavos?: number
  custoProducaoCentavos?: number
  custoReposicaoCentavos?: number
  /** RF-509: permite marcar produzido neste painel. */
  podeMarcarProducao?: boolean
}

export interface PainelFinanceiro {
  recebidoCentavos: number
  aReceberCentavos: number
  pagos: number
  parciais: number
  naoPagos: number
  criterio: string
}

export interface PainelDeHoje {
  data: ISODateString
  papel: PapelMembro
  totalDePedidos: number
  porStatus: Partial<Record<StatusPedido, number>>
  /** Dono, Gerente e Cozinha. */
  producao?: PainelDeProducao
  exigemAcao: PedidoQueExigeAcao[]
  entregas: PedidoDoDia[]
  /** Dono, Gerente e Atendente. */
  financeiro?: PainelFinanceiro
  /** Dono e Gerente, com o módulo Nutrição ativo. */
  pendenciasNutricionais?: PendenciaNutricional[] | null
  alertasInflacao?: { id: string; criadoEm: string; dados: DadosDoAlertaDeInflacao }[]
  /** Dono e Gerente: ajustes de “saldo não registrado” na conclusão (#196). */
  divergenciasEstoque?: {
    id: string
    insumoId: string
    nome: string
    unidade: string
    quantidade: string
    criadoEm: string
  }[]
  previsaoProducao?: { data: ISODateString; producao: PainelDeProducao }[]
}

function janelaDoPedido(inicio: string | null, fim: string | null): string | null {
  if (inicio && fim) return `${inicio} às ${fim}`
  return inicio ?? fim ?? null
}

function painelDeProducaoDe(calculado: PlanoCalculado, verCusto: boolean): PainelDeProducao {
  const producao = projetarProducao(calculado, verCusto)
  const necessidades = projetarNecessidades(calculado, verCusto)
  const compras = necessidades.necessidades.filter((n) => n.embalagens > 0)
  const painel: PainelDeProducao = {
    produtos: producao.produtos.map((p) => ({ produtoId: p.produtoId, nome: p.nome, quantidade: p.quantidade })),
    unidades: producao.resumo.unidades,
    compras: compras.slice(0, LIMITE_DE_COMPRAS).map((n) => ({
      insumoId: n.insumoId,
      nome: n.nome,
      unidade: n.unidade as UnidadeDaLista,
      quantidadeNecessaria: n.quantidadeAComprar,
      motivo: n.motivo,
      embalagens: n.embalagens,
      embalagemQuantidade: n.embalagem.quantidade,
    })),
    totalDeInsumos: compras.length,
  }
  if ("custoEstimadoCentavos" in necessidades) {
    painel.custoEstimadoCentavos = necessidades.custoEstimadoCentavos
    painel.custoProducaoCentavos = necessidades.custoProducaoCentavos
    painel.custoReposicaoCentavos = necessidades.custoReposicaoCentavos
  }
  return painel
}

async function montarProducao(tenantId: string, papel: PapelMembro, de: ISODateString, ate: ISODateString = de, incluirPendentes = false): Promise<PainelDeProducao> {
  return painelDeProducaoDe(await calcularPlanoDoPeriodo(tenantId, { de, ate, incluirPendentes }), podeVerCusto(papel))
}

/** Uma consulta ao período; fatia por data em memória para a previsão dos próximos 7 dias. */
async function montarPrevisaoProducao(tenantId: string, papel: PapelMembro, hoje: ISODateString): Promise<{ data: ISODateString; producao: PainelDeProducao }[]> {
  const verCusto = podeVerCusto(papel)
  const de = somarDias(hoje, 1)
  const ate = somarDias(hoje, 7)
  const calculado = await calcularPlanoDoPeriodo(tenantId, { de, ate, incluirPendentes: true })
  const previsao: { data: ISODateString; producao: PainelDeProducao }[] = []
  for (let offset = 1; offset <= 7; offset++) {
    const dataPrevisao = somarDias(hoje, offset)
    const pedidosDoDia = calculado.pedidos.filter((pedido) => pedido.dataEntrega === dataPrevisao)
    if (pedidosDoDia.length === 0) continue
    const plano = planejarProducao(pedidosDoDia, { de: dataPrevisao, ate: dataPrevisao, incluirPendentes: true }, calculado.catalogo)
    const doDia: PlanoCalculado = {
      ...calculado,
      periodo: { de: dataPrevisao, ate: dataPrevisao, incluirPendentes: true },
      pedidos: pedidosDoDia,
      plano,
    }
    const producao = painelDeProducaoDe(doDia, verCusto)
    if (producao.produtos.length > 0) previsao.push({ data: dataPrevisao, producao })
  }
  return previsao
}

/**
 * Valores dos pedidos com entrega na data, sem cancelados. Recebido = pagamentos confirmados;
 * a receber = total menos recebido (nunca negativo). Um pedido com pagamento parcial entra uma vez
 * em cada lado: a parte paga em "recebido" e o saldo em "a receber".
 */
function totalizarFinanceiro(
  pedidos: { totalCentavos: number; pagamentos: { valorCentavos: number }[] }[],
): PainelFinanceiro {
  let recebido = 0
  let aReceber = 0
  let pagos = 0
  let parciais = 0
  let naoPagos = 0
  for (const pedido of pedidos) {
    const pago = pedido.pagamentos.reduce((soma, p) => soma + p.valorCentavos, 0)
    const saldo = Math.max(0, pedido.totalCentavos - pago)
    recebido += Math.min(pago, pedido.totalCentavos)
    aReceber += saldo
    if (saldo === 0) pagos += 1
    else if (pago > 0) parciais += 1
    else naoPagos += 1
  }
  return {
    recebidoCentavos: recebido,
    aReceberCentavos: aReceber,
    pagos,
    parciais,
    naoPagos,
    criterio: "Sem cancelados. Recebido = pagos confirmados; a receber = total − recebido.",
  }
}

function sobreOPedido(p: { id: string; numero: number; cliente: { nome: string } }) {
  return { id: p.id, numero: p.numero, cliente: p.cliente.nome }
}

/** GET do painel "Hoje" para a data informada (já no fuso do negócio). */
export async function obterPainelDeHoje(tenantId: string, papel: PapelMembro, data: ISODateString): Promise<PainelDeHoje> {
  const db = prismaDoTenant(tenantId)
  const dia = paraDataDoBanco(data)
  const verFinanceiro = PAPEIS_FINANCEIROS.includes(papel)
  const soEntregas = papel === "ENTREGADOR"

  const [doDia, atrasados] = await Promise.all([
    db.pedido.findMany({
      where: { dataEntrega: dia, status: { not: "CANCELADO" }, ...(soEntregas ? { tipoEntrega: "ENTREGA" } : {}) },
      select: {
        id: true,
        numero: true,
        status: true,
        tipoEntrega: true,
        janelaInicio: true,
        janelaFim: true,
        totalCentavos: true,
        pagoComPacoteCentavos: true,
        dataEntrega: true,
        cliente: { select: { nome: true } },
        pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } },
      },
      orderBy: [{ janelaInicio: "asc" }, { numero: "asc" }],
    }),
    soEntregas
      ? Promise.resolve([])
      : db.pedido.findMany({
          where: { dataEntrega: { lt: dia }, status: { in: STATUS_ABERTOS } },
          select: { id: true, numero: true, dataEntrega: true, cliente: { select: { nome: true } } },
          orderBy: { dataEntrega: "asc" },
          take: LIMITE_DE_ACOES,
        }),
  ])

  const porStatus: Partial<Record<StatusPedido, number>> = {}
  for (const pedido of doDia) porStatus[pedido.status] = (porStatus[pedido.status] ?? 0) + 1

  const exigemAcao: PedidoQueExigeAcao[] = []
  if (!soEntregas) {
    for (const p of doDia.filter((x) => x.status === "PENDENTE"))
      exigemAcao.push({ ...sobreOPedido(p), motivo: "Aguardando confirmação", dataEntrega: daDataDoBanco(p.dataEntrega) })
    for (const p of atrasados)
      exigemAcao.push({ ...sobreOPedido(p), motivo: "Entrega atrasada", dataEntrega: daDataDoBanco(p.dataEntrega) })
    if (verFinanceiro) {
      for (const p of doDia.filter((x) => x.status === "ENTREGUE")) {
        const pago =
          p.pagamentos.reduce((soma, x) => soma + x.valorCentavos, 0) + (p.pagoComPacoteCentavos ?? 0)
        if (pago < p.totalCentavos)
          exigemAcao.push({ ...sobreOPedido(p), motivo: "Entregue sem pagamento completo", dataEntrega: daDataDoBanco(p.dataEntrega) })
      }
    }
  }

  const entregas: PedidoDoDia[] = doDia
    .filter((p) => (soEntregas ? true : p.status !== "PENDENTE"))
    .map((p) => ({
      id: p.id,
      numero: p.numero,
      cliente: p.cliente.nome,
      status: p.status,
      tipoEntrega: p.tipoEntrega,
      janela: janelaDoPedido(p.janelaInicio, p.janelaFim),
      janelaInicio: p.janelaInicio,
      janelaFim: p.janelaFim,
    }))

  const painel: PainelDeHoje = {
    data,
    papel,
    totalDePedidos: doDia.length,
    porStatus: soEntregas ? {} : porStatus,
    exigemAcao: exigemAcao.slice(0, LIMITE_DE_ACOES),
    entregas,
  }
  if (podeAcessarProducao(papel)) {
    const estoqueAtivo = await db.tenantModulo.findFirst({
      where: { modulo: "ESTOQUE", ativo: true },
      select: { id: true },
    })
    const [producao, previsaoProducao] = await Promise.all([
      montarProducao(tenantId, papel, data),
      montarPrevisaoProducao(tenantId, papel, data),
    ])
    if (!estoqueAtivo) {
      const marcacoes = await obterMarcacoesDoPeriodo(tenantId, {
        de: data,
        ate: data,
        incluirPendentes: false,
      })
      const marcacoesDoDia = marcacoes.get(data)
      producao.podeMarcarProducao = true
      producao.produtos = producao.produtos.map((produto) => ({
        ...produto,
        quantidadeProduzida: marcacoesDoDia?.get(produto.produtoId) ?? 0,
      }))
    }
    painel.producao = producao
    painel.previsaoProducao = previsaoProducao
  }
  if (verFinanceiro) painel.financeiro = totalizarFinanceiro(doDia)
  if (papel === "DONO" || papel === "GERENTE") painel.pendenciasNutricionais = await listarPendenciasDeHoje(tenantId)
  if (papel === "DONO" || papel === "GERENTE") {
    painel.alertasInflacao = await prismaDoTenant(tenantId).alertaInflacaoInsumo.findMany({
      where: { dispensadoEm: null },
      orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
      take: 15,
      select: { id: true, criadoEm: true, dados: true },
    }).then((itens) => itens.map((item) => ({
      id: item.id,
      criadoEm: item.criadoEm.toISOString(),
      dados: item.dados as DadosDoAlertaDeInflacao,
    })))
    const desde = somarDias(data, -14)
    painel.divergenciasEstoque = await prismaDoTenant(tenantId).movimentacaoEstoque.findMany({
      where: {
        tipo: "AJUSTE",
        motivo: MOTIVO_SALDO_NAO_REGISTRADO,
        createdAt: { gte: new Date(`${desde}T00:00:00.000Z`) },
        insumoId: { not: null },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 15,
      select: {
        id: true,
        insumoId: true,
        quantidade: true,
        createdAt: true,
        insumo: { select: { nome: true, unidadeBase: true } },
      },
    }).then((itens) => itens.map((item) => ({
      id: item.id,
      insumoId: item.insumoId!,
      nome: item.insumo?.nome ?? "Insumo",
      unidade: item.insumo?.unidadeBase ?? "UN",
      quantidade: item.quantidade.toString(),
      criadoEm: item.createdAt.toISOString(),
    })))
  }
  return painel
}
