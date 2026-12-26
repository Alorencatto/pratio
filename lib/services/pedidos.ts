import { exigirCriacaoNoPlano, travarCriacaoNoPlano } from "@/lib/services/uso-do-plano"
import { calcularSinal } from "@/lib/domain/sinal-do-pedido"
import { randomBytes } from "node:crypto"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { CanalPedido, PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { podeTransicionar } from "@/lib/domain/status-pedido"
import { custoDoPedido, descontoEmCentavos, descontoExigeAprovacao, margemDoPedido, subtotalDoPedido, taxasDePagamento, totalDoPedido } from "@/lib/domain/pedido"
import { statusPagamentoDoPedido } from "@/lib/domain/pagamento"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { produtoDisponivelParaCliente } from "@/lib/domain/produto"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosAtualizarPedido, DadosCriarPedido, FiltrosDePedidos } from "@/lib/schemas/pedido"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { proximoNumero } from "@/lib/services/contador-sequencial"
import {
  gravarConsumosDoPedido,
  planejarAbatimentosNaTransacao,
} from "@/lib/services/pacotes"
import { exigirAvisosAceitos } from "@/lib/services/agenda"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export { transicionarStatus } from "./status-do-pedido"

export type AtorDoPedido = { userId: string | null; papel: PapelMembro }
/** Canal permanece extensível (ex.: IFOOD na #128). VITRINE só para histórico; não criar novos por esse canal. */
export type OpcaoPreco = {
  sinalPercentual?: number
  canal?: CanalPedido
  assinaturaId?: string
  cardapioId?: string
  precos?: Record<string, number>
  chaveIdempotencia?: string
  hashIdempotencia?: string
  idExterno?: string
  taxasCanalCentavos?: number
  itensExternosPendentes?: Prisma.InputJsonValue
  nomeClienteExterno?: string
  /** Totais do canal mandam quando informados (payload iFood). */
  totaisDoCanal?: {
    subtotalCentavos: number
    descontoCentavos: number
    taxaEntregaCentavos: number
    totalCentavos: number
  }
  descricaoCriacao?: string
}
const incluiPedido = { itens: { orderBy: { id: "asc" as const } }, eventos: { orderBy: { createdAt: "asc" as const } }, pagamentos: { orderBy: { createdAt: "asc" as const } }, entrega: true, cliente: { select: { id: true, nome: true, telefone: true } } }

function validarData(iso: string, timezone: string) {
  if (iso < hojeNoFuso(timezone)) throw new ErroDeNegocio(422, "DATA_NO_PASSADO", "A data de entrega deve ser hoje ou futura.")
}
function formatar(valor: number) { return Math.round(valor) }
async function validarAprovacao(
  tx: Prisma.TransactionClient,
  tenantId: string,
  papel: PapelMembro,
  desconto: number,
  subtotal: number,
) {
  const config = await tx.configFinanceira.findUnique({ where: { tenantId }, select: { limiteDescontoPercent: true } })
  const limite = config?.limiteDescontoPercent.toNumber() ?? 10
  if (descontoExigeAprovacao(desconto, subtotal, limite) && !["DONO", "GERENTE"].includes(papel)) throw new ErroDeNegocio(403, "DESCONTO_ACIMA_DO_LIMITE", "O desconto ultrapassa o limite do seu perfil.")
}
type ProdutoComCusto = {
  id: string
  nome: string
  clienteId: string | null
  precoVendaCentavos: number
  custoTotalCentavos: Prisma.Decimal
  custoDiretoCentavos: Prisma.Decimal
  custoIndiretoCentavos: Prisma.Decimal
}

function garantirProdutosDoCliente(produtos: ProdutoComCusto[], clienteId: string) {
  if (produtos.some((p) => !produtoDisponivelParaCliente(p.clienteId, clienteId))) {
    throw new ErroDeNegocio(
      422,
      "PRODUTO_DE_OUTRO_CLIENTE",
      "Este produto é personalizado de outro cliente e não pode entrar neste pedido.",
    )
  }
}

function dadosFinanceiros(dados: Pick<DadosCriarPedido, "itens" | "taxaEntregaCentavos" | "desconto">, produtos: ProdutoComCusto[]) {
  const mapa = new Map(produtos.map((p) => [p.id, p]))
  const linhas = dados.itens.map((i) => {
    const p = mapa.get(i.produtoId)
    if (!p) throw naoEncontrado("Produto")
    const custoDiretoUnitarioCentavos = formatar(p.custoDiretoCentavos.toNumber())
    const custoIndiretoUnitarioCentavos = formatar(p.custoIndiretoCentavos.toNumber())
    return {
      ...i,
      nomeSnapshot: p.nome,
      precoUnitarioCentavos: p.precoVendaCentavos,
      custoDiretoUnitarioCentavos,
      custoIndiretoUnitarioCentavos,
      custoUnitarioCentavos: custoDiretoUnitarioCentavos + custoIndiretoUnitarioCentavos,
    }
  })
  const subtotal = subtotalDoPedido(linhas)
  const desconto = dados.desconto ? descontoEmCentavos(dados.desconto, subtotal) : 0
  const total = totalDoPedido(subtotal, desconto, dados.taxaEntregaCentavos)
  const custo = custoDoPedido(linhas)
  const custoDireto = linhas.reduce((s, l) => s + l.quantidade * l.custoDiretoUnitarioCentavos, 0)
  const custoIndireto = linhas.reduce((s, l) => s + l.quantidade * l.custoIndiretoUnitarioCentavos, 0)
  return { linhas, subtotal, desconto, total, custo, custoDireto, custoIndireto }
}

const selectCustoProduto = {
  id: true, nome: true, clienteId: true, precoVendaCentavos: true, custoTotalCentavos: true, custoDiretoCentavos: true, custoIndiretoCentavos: true,
} as const

export async function criarPedidoNaTransacao(tx: Prisma.TransactionClient, tenantId: string, ator: AtorDoPedido, dados: DadosCriarPedido | DadosAtualizarPedido, extras: { clienteId: string; confirmar: boolean; motivoDesconto?: string; timezone?: string }, opcoes: OpcaoPreco = {}) {
  const numero = await proximoNumero(tenantId, "pedido", tx)
  const idsProduto = [...new Set(dados.itens.map((i) => i.produtoId))]
  const produtos = idsProduto.length
    ? await tx.produto.findMany({ where: { id: { in: idsProduto }, ativo: true }, select: selectCustoProduto })
    : []
  if (produtos.length !== idsProduto.length) throw new ErroDeNegocio(422, "PRODUTO_INATIVO", "Um ou mais produtos não existem ou estão inativos.")
  if (produtos.length) garantirProdutosDoCliente(produtos, extras.clienteId)
  const financeiros = produtos.length
    ? dadosFinanceiros(dados, produtos)
    : { linhas: [] as ReturnType<typeof dadosFinanceiros>["linhas"], subtotal: 0, desconto: 0, total: 0, custo: 0, custoDireto: 0, custoIndireto: 0 }
  const snapshot = financeiros.linhas.map((i, indice) => ({
    ...i,
    indice,
    precoUnitarioCentavos: opcoes.precos?.[i.produtoId] ?? i.precoUnitarioCentavos,
    totalCentavos: Math.round(i.quantidade * (opcoes.precos?.[i.produtoId] ?? i.precoUnitarioCentavos)),
  }))
  const timezone = extras.timezone ?? "America/Sao_Paulo"
  const planoPacote = await planejarAbatimentosNaTransacao(
    tx as unknown as Parameters<typeof planejarAbatimentosNaTransacao>[0],
    tenantId,
    extras.clienteId,
    timezone,
    snapshot,
    dados.abatimentosPacote ?? [],
  )
  const subtotalCalculado = snapshot.reduce((s, l) => s + l.totalCentavos, 0)
  const descontoCalculado = dados.desconto ? descontoEmCentavos(dados.desconto, subtotalCalculado) : 0
  const totais = opcoes.totaisDoCanal
  const subtotal = totais?.subtotalCentavos ?? subtotalCalculado
  const desconto = totais?.descontoCentavos ?? descontoCalculado
  const taxaEntrega = totais?.taxaEntregaCentavos ?? dados.taxaEntregaCentavos
  const total = totais?.totalCentavos ?? totalDoPedido(subtotalCalculado, descontoCalculado, dados.taxaEntregaCentavos)
  const custo = custoDoPedido(snapshot)
  const custoDireto = snapshot.reduce((s, l) => s + l.quantidade * l.custoDiretoUnitarioCentavos, 0)
  const custoIndireto = snapshot.reduce((s, l) => s + l.quantidade * l.custoIndiretoUnitarioCentavos, 0)
  const sinalPercentual = opcoes.sinalPercentual ?? 0
  const sinalCentavos = calcularSinal(total, sinalPercentual)
  const statusPagamento = statusPagamentoDoPedido(total, [], planoPacote.pagoComPacoteCentavos)
  const pedido = await tx.pedido.create({
    data: {
      tenantId,
      numero,
      sinalPercentual,
      sinalCentavos,
      clienteId: extras.clienteId,
      assinaturaId: opcoes.assinaturaId,
      cardapioId: opcoes.cardapioId,
      canal: opcoes.canal ?? "MANUAL",
      tipoEntrega: dados.tipoEntrega,
      dataEntrega: paraDataDoBanco(dados.dataEntrega as ISODateString),
      janelaInicio: dados.janelaInicio,
      janelaFim: dados.janelaFim,
      enderecoEntrega: dados.enderecoEntrega ?? undefined,
      subtotalCentavos: subtotal,
      descontoCentavos: desconto,
      descontoMotivo: extras.motivoDesconto,
      taxaEntregaCentavos: taxaEntrega,
      totalCentavos: total,
      pagoComPacoteCentavos: planoPacote.pagoComPacoteCentavos,
      statusPagamento,
      custoDiretoCentavos: custoDireto,
      custoIndiretoCentavos: custoIndireto,
      custoTotalCentavos: custo,
      observacoes: dados.observacoes,
      criadoPorId: ator.userId,
      publicToken: randomBytes(24).toString("base64url"),
      chaveIdempotencia: opcoes.chaveIdempotencia,
      hashIdempotencia: opcoes.hashIdempotencia,
      idExterno: opcoes.idExterno,
      taxasCanalCentavos: opcoes.taxasCanalCentavos ?? 0,
      itensExternosPendentes: opcoes.itensExternosPendentes ?? [],
      nomeClienteExterno: opcoes.nomeClienteExterno,
    },
    select: { sinalPercentual: true, sinalCentavos: true, id: true, numero: true, subtotalCentavos: true, descontoCentavos: true, publicToken: true, totalCentavos: true, pagoComPacoteCentavos: true },
  })
  const itensCriados: { id: string; indice: number }[] = []
  for (const i of snapshot) {
    const item = await tx.pedidoItem.create({
      data: {
        tenantId,
        pedidoId: pedido.id,
        produtoId: i.produtoId,
        nomeSnapshot: i.nomeSnapshot,
        quantidade: i.quantidade,
        precoUnitarioCentavos: i.precoUnitarioCentavos,
        custoDiretoUnitarioCentavos: i.custoDiretoUnitarioCentavos,
        custoIndiretoUnitarioCentavos: i.custoIndiretoUnitarioCentavos,
        custoUnitarioCentavos: i.custoUnitarioCentavos,
        totalCentavos: i.totalCentavos,
        observacao: i.observacao,
      },
      select: { id: true },
    })
    itensCriados.push({ id: item.id, indice: i.indice })
  }
  await gravarConsumosDoPedido(
    tx as unknown as Parameters<typeof gravarConsumosDoPedido>[0],
    tenantId,
    pedido.id,
    itensCriados,
    planoPacote,
    timezone,
  )
  await tx.pedidoEvento.create({
    data: {
      tenantId,
      pedidoId: pedido.id,
      tipo: "STATUS",
      statusNovo: "PENDENTE",
      descricao: opcoes.descricaoCriacao ?? "Pedido criado",
      userId: ator.userId,
    },
  })
  if (planoPacote.pagoComPacoteCentavos > 0) {
    await tx.pedidoEvento.create({
      data: {
        tenantId,
        pedidoId: pedido.id,
        tipo: "PAGAMENTO",
        descricao: `Pago com pacote: ${planoPacote.pagoComPacoteCentavos} centavos`,
        userId: ator.userId,
      },
    })
  }
  if (desconto > 0 && !opcoes.totaisDoCanal) await validarAprovacao(tx, tenantId, ator.papel, desconto, subtotal)
  if (extras.confirmar) {
    const permissao = podeTransicionar("PENDENTE", "CONFIRMADO", dados.tipoEntrega, ator.papel)
    if (!permissao.ok) throw new ErroDeNegocio(403, permissao.code, permissao.motivo)
    await tx.pedido.update({ where: { id: pedido.id }, data: { status: "CONFIRMADO" } })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: pedido.id, tipo: "STATUS", statusAnterior: "PENDENTE", statusNovo: "CONFIRMADO", descricao: "Pedido confirmado na criação", userId: ator.userId } })
  }
  return pedido
}

export async function criarPedido(tenantId: string, ator: AtorDoPedido, dados: DadosCriarPedido, opcoes: OpcaoPreco = {}) {
  const timezone = (await prismaDoTenant(tenantId).tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })).timezone
  validarData(dados.dataEntrega, timezone)
  const avisos = opcoes.canal === "ASSINATURA"
    ? []
    : await exigirAvisosAceitos(tenantId, { data: dados.dataEntrega, itens: dados.itens.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })) }, dados.aceitarAvisos !== false)
  const pedido = await prismaDoTenant(tenantId).$transaction(async (transacao) => {
    await travarCriacaoNoPlano(transacao, tenantId)
    await exigirCriacaoNoPlano(transacao, tenantId, "pedidos")
    const tx = transacao as unknown as Prisma.TransactionClient
    await travarCapacidade(tx, tenantId, dados.dataEntrega, dados.itens.map((item) => item.produtoId))
    const clientes = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM clientes WHERE "tenantId" = ${tenantId} AND id = ${dados.clienteId} AND ativo FOR UPDATE`
    const cliente = clientes[0]
    if (!cliente) throw naoEncontrado("Cliente")
    return criarPedidoNaTransacao(
      tx,
      tenantId,
      ator,
      dados,
      { clienteId: dados.clienteId, confirmar: dados.confirmarAoCriar, motivoDesconto: dados.descontoMotivo, timezone },
      opcoes,
    )
  })
  if (avisos.length) {
    await prismaDoTenant(tenantId).pedidoEvento.create({
      data: { tenantId, pedidoId: pedido.id, tipo: "CAPACIDADE", descricao: `Aceito com avisos da agenda: ${avisos.map((aviso) => aviso.mensagem).join(" ")}`, userId: ator.userId },
    })
  }
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: pedido.id, acao: "CRIAR", depois: { eventoProduto: "pedido_criado", canal: opcoes.canal ?? "MANUAL" } })
  if (dados.desconto) await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: pedido.id, acao: "DESCONTO", depois: { descontoCentavos: pedido.descontoCentavos, motivo: dados.descontoMotivo } })
  return pedido
}

export async function travarCapacidade(tx: Prisma.TransactionClient, tenantId: string, data: string, produtoIds: string[]) {
  for (const produtoId of [...new Set(produtoIds)].sort()) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`pratio:${tenantId}`}), hashtext(${`${produtoId}:${data}`})) IS NULL AS bloqueado`
  }
}

export async function obterPedido(tenantId: string, id: string, papel: PapelMembro) {
  const db = prismaDoTenant(tenantId)
  const p = await db.pedido.findFirst({ where: { id }, include: incluiPedido })
  if (!p) return null
  if (papel === "ENTREGADOR" && (p.tipoEntrega !== "ENTREGA" || !["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"].includes(p.status))) return null
  const podePagamento = ["DONO", "GERENTE", "ATENDENTE"].includes(papel)
  const verEndereco = papel !== "COZINHA"
  const verCliente = papel !== "COZINHA"
  const verCusto = ["DONO", "GERENTE"].includes(papel)
  const idsAutores = [...new Set(p.eventos.map((e) => e.userId).filter((x): x is string => Boolean(x)))]
  const autores = await db.membership.findMany({ where: { userId: { in: idsAutores } }, select: { userId: true, user: { select: { nome: true } } } })
  const nomes = new Map(autores.map((a) => [a.userId, a.user.nome]))
  const config = verCusto ? await db.configFinanceira.findUnique({ where: { tenantId }, select: { taxaPixPercent: true, taxaCartaoPercent: true } }) : null
  const taxas = config ? taxasDePagamento(p.pagamentos.filter((x) => x.status === "CONFIRMADO"), { pixPercent: config.taxaPixPercent.toNumber(), cartaoPercent: config.taxaCartaoPercent.toNumber() }) : 0
  return { ...p, dataEntrega: daDataDoBanco(p.dataEntrega), enderecoEntrega: verEndereco ? p.enderecoEntrega : null, cliente: verCliente ? p.cliente : { id: p.cliente.id, nome: p.cliente.nome }, pagamentos: podePagamento ? p.pagamentos : [], eventos: p.eventos.map((e) => ({ ...e, autorNome: e.userId ? nomes.get(e.userId) ?? "Membro" : "Sistema" })), itens: p.itens.map((i) => ({ ...i, custoUnitarioCentavos: verCusto ? i.custoUnitarioCentavos : null })), custoTotalCentavos: verCusto ? p.custoTotalCentavos : null, margemCentavos: verCusto ? margemDoPedido({ total: p.totalCentavos, taxaEntrega: p.taxaEntregaCentavos, custo: p.custoTotalCentavos, taxasDePagamento: taxas, taxasCanalCentavos: p.taxasCanalCentavos }) : null }
}

export async function listarPedidos(tenantId: string, filtros: FiltrosDePedidos, papel: PapelMembro) {
  const status = filtros.status?.split(",").filter(Boolean) as StatusPedido[] | undefined
  const buscaNum = filtros.busca && /^\d+$/.test(filtros.busca) ? Number(filtros.busca) : undefined
  const entregador = papel === "ENTREGADOR" ? ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"] as StatusPedido[] : undefined
  const linhas = await prismaDoTenant(tenantId).pedido.findMany({ where: { ...(filtros.de || filtros.ate ? { dataEntrega: { ...(filtros.de ? { gte: paraDataDoBanco(filtros.de as ISODateString) } : {}), ...(filtros.ate ? { lte: paraDataDoBanco(filtros.ate as ISODateString) } : {}) } } : {}), ...(status ? { status: { in: status } } : {}), ...(entregador ? { status: { in: entregador }, tipoEntrega: "ENTREGA" } : {}), ...(filtros.pagamento ? { statusPagamento: filtros.pagamento } : {}), ...(filtros.clienteId ? { clienteId: filtros.clienteId } : {}), ...(filtros.busca ? { OR: [{ ...(buscaNum ? { numero: buscaNum } : { numero: -1 }) }, { cliente: { nome: { contains: filtros.busca, mode: "insensitive" } } }] } : {}) }, include: { itens: { orderBy: { id: "asc" } }, cliente: { select: { id: true, nome: true, telefone: papel === "COZINHA" ? false : true } }, eventos: { where: { tipo: "STATUS", statusAnterior: null, descricao: { contains: "via MCP" } }, select: { id: true }, take: 1 } }, orderBy: [{ dataEntrega: "asc" }, { numero: "asc" }], take: filtros.limite + 1, ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}) })
  const verCusto = ["DONO", "GERENTE"].includes(papel)
  const itens = linhas.slice(0, filtros.limite).map((p) => ({ ...p, dataEntrega: daDataDoBanco(p.dataEntrega), criadoViaMcp: p.eventos.length > 0, eventos: undefined, custoTotalCentavos: verCusto ? p.custoTotalCentavos : null, itens: p.itens.map((i) => ({ ...i, custoUnitarioCentavos: verCusto ? i.custoUnitarioCentavos : null })), pagamentos: undefined }))
  return { itens, proximoCursor: linhas.length > filtros.limite ? itens.at(-1)?.id ?? null : null }
}

export { atualizarPedido, duplicarPedido, cancelarPedido } from "@/lib/services/pedidos-manutencao"
