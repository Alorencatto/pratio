import { exigirCriacaoNoPlano, travarCriacaoNoPlano } from "@/lib/services/uso-do-plano"
import { movimentarProdutosDoPedido } from "@/lib/services/estoque-produtos"
import { calcularSinal } from "@/lib/domain/sinal-do-pedido"
import { randomBytes } from "node:crypto"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { CanalPedido, PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { podeCancelar, podeEditarItens, podeTransicionar } from "@/lib/domain/status-pedido"
import { custoDoPedido, descontoEmCentavos, descontoExigeAprovacao, margemDoPedido, subtotalDoPedido, taxasDePagamento, totalDoPedido } from "@/lib/domain/pedido"
import { statusPagamentoDoPedido } from "@/lib/domain/pagamento"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { produtoDisponivelParaCliente } from "@/lib/domain/produto"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosAtualizarPedido, DadosCriarPedido, FiltrosDePedidos } from "@/lib/schemas/pedido"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { proximoNumero } from "@/lib/services/contador-sequencial"
import {
  estornarConsumosDoPedido,
  gravarConsumosDoPedido,
  planejarAbatimentosNaTransacao,
} from "@/lib/services/pacotes"
import { exigirAvisosAceitos } from "@/lib/services/agenda"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export { transicionarStatus } from "./status-do-pedido"

export type AtorDoPedido = { userId: string | null; papel: PapelMembro }
/** Canal permanece extensível (ex.: IFOOD na #128). VITRINE só para histórico; não criar novos por esse canal. */
type OpcaoPreco = { sinalPercentual?: number; canal?: CanalPedido; assinaturaId?: string; cardapioId?: string; precos?: Record<string, number>; chaveIdempotencia?: string; hashIdempotencia?: string }
const incluiPedido = { itens: { orderBy: { id: "asc" as const } }, eventos: { orderBy: { createdAt: "asc" as const } }, pagamentos: { orderBy: { createdAt: "asc" as const } }, entrega: true, cliente: { select: { id: true, nome: true, telefone: true } } }

function validarData(iso: string, timezone: string) {
  if (iso < hojeNoFuso(timezone)) throw new ErroDeNegocio(422, "DATA_NO_PASSADO", "A data de entrega deve ser hoje ou futura.")
}
function formatar(valor: number) { return Math.round(valor) }
async function validarAprovacao(tenantId: string, papel: PapelMembro, desconto: number, subtotal: number) {
  const config = await prismaDoTenant(tenantId).configFinanceira.findUnique({ where: { tenantId }, select: { limiteDescontoPercent: true } })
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
  const produtos = await tx.produto.findMany({ where: { id: { in: dados.itens.map((i) => i.produtoId) }, ativo: true }, select: selectCustoProduto })
  if (produtos.length !== new Set(dados.itens.map((i) => i.produtoId)).size) throw new ErroDeNegocio(422, "PRODUTO_INATIVO", "Um ou mais produtos não existem ou estão inativos.")
  garantirProdutosDoCliente(produtos, extras.clienteId)
  const financeiros = dadosFinanceiros(dados, produtos)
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
  const subtotal = snapshot.reduce((s, l) => s + l.totalCentavos, 0)
  const desconto = dados.desconto ? descontoEmCentavos(dados.desconto, subtotal) : 0
  const total = totalDoPedido(subtotal, desconto, dados.taxaEntregaCentavos), custo = custoDoPedido(snapshot)
  const custoDireto = snapshot.reduce((s, l) => s + l.quantidade * l.custoDiretoUnitarioCentavos, 0)
  const custoIndireto = snapshot.reduce((s, l) => s + l.quantidade * l.custoIndiretoUnitarioCentavos, 0)
  const sinalPercentual = opcoes.sinalPercentual ?? 0
  const sinalCentavos = calcularSinal(total, sinalPercentual)
  const statusPagamento = statusPagamentoDoPedido(total, [], planoPacote.pagoComPacoteCentavos)
  const pedido = await tx.pedido.create({ data: { tenantId, numero, sinalPercentual, sinalCentavos, clienteId: extras.clienteId, assinaturaId: opcoes.assinaturaId, cardapioId: opcoes.cardapioId, canal: opcoes.canal ?? "MANUAL", tipoEntrega: dados.tipoEntrega, dataEntrega: paraDataDoBanco(dados.dataEntrega as ISODateString), janelaInicio: dados.janelaInicio, janelaFim: dados.janelaFim, enderecoEntrega: dados.enderecoEntrega ?? undefined, subtotalCentavos: subtotal, descontoCentavos: desconto, descontoMotivo: extras.motivoDesconto, taxaEntregaCentavos: dados.taxaEntregaCentavos, totalCentavos: total, pagoComPacoteCentavos: planoPacote.pagoComPacoteCentavos, statusPagamento, custoDiretoCentavos: custoDireto, custoIndiretoCentavos: custoIndireto, custoTotalCentavos: custo, observacoes: dados.observacoes, criadoPorId: ator.userId, publicToken: randomBytes(24).toString("base64url"), chaveIdempotencia: opcoes.chaveIdempotencia, hashIdempotencia: opcoes.hashIdempotencia }, select: { sinalPercentual: true, sinalCentavos: true, id: true, numero: true, subtotalCentavos: true, descontoCentavos: true, publicToken: true, totalCentavos: true, pagoComPacoteCentavos: true } })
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
  await tx.pedidoEvento.create({ data: { tenantId, pedidoId: pedido.id, tipo: "STATUS", statusNovo: "PENDENTE", descricao: "Pedido criado", userId: ator.userId } })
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
  if (desconto > 0) await validarAprovacao(tenantId, ator.papel, desconto, subtotal)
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
  return { ...p, dataEntrega: daDataDoBanco(p.dataEntrega), enderecoEntrega: verEndereco ? p.enderecoEntrega : null, cliente: verCliente ? p.cliente : { id: p.cliente.id, nome: p.cliente.nome }, pagamentos: podePagamento ? p.pagamentos : [], eventos: p.eventos.map((e) => ({ ...e, autorNome: e.userId ? nomes.get(e.userId) ?? "Membro" : "Sistema" })), itens: p.itens.map((i) => ({ ...i, custoUnitarioCentavos: verCusto ? i.custoUnitarioCentavos : null })), custoTotalCentavos: verCusto ? p.custoTotalCentavos : null, margemCentavos: verCusto ? margemDoPedido({ total: p.totalCentavos, taxaEntrega: p.taxaEntregaCentavos, custo: p.custoTotalCentavos, taxasDePagamento: taxas }) : null }
}

export async function listarPedidos(tenantId: string, filtros: FiltrosDePedidos, papel: PapelMembro) {
  const status = filtros.status?.split(",").filter(Boolean) as StatusPedido[] | undefined
  const buscaNum = filtros.busca && /^\d+$/.test(filtros.busca) ? Number(filtros.busca) : undefined
  const entregador = papel === "ENTREGADOR" ? ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"] as StatusPedido[] : undefined
  const linhas = await prismaDoTenant(tenantId).pedido.findMany({ where: { ...(filtros.de || filtros.ate ? { dataEntrega: { ...(filtros.de ? { gte: paraDataDoBanco(filtros.de as ISODateString) } : {}), ...(filtros.ate ? { lte: paraDataDoBanco(filtros.ate as ISODateString) } : {}) } } : {}), ...(status ? { status: { in: status } } : {}), ...(entregador ? { status: { in: entregador }, tipoEntrega: "ENTREGA" } : {}), ...(filtros.pagamento ? { statusPagamento: filtros.pagamento } : {}), ...(filtros.clienteId ? { clienteId: filtros.clienteId } : {}), ...(filtros.busca ? { OR: [{ ...(buscaNum ? { numero: buscaNum } : { numero: -1 }) }, { cliente: { nome: { contains: filtros.busca, mode: "insensitive" } } }] } : {}) }, include: { itens: { orderBy: { id: "asc" } }, cliente: { select: { id: true, nome: true, telefone: papel === "COZINHA" ? false : true } } }, orderBy: [{ dataEntrega: "asc" }, { numero: "asc" }], take: filtros.limite + 1, ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}) })
  const verCusto = ["DONO", "GERENTE"].includes(papel)
  const itens = linhas.slice(0, filtros.limite).map((p) => ({ ...p, dataEntrega: daDataDoBanco(p.dataEntrega), custoTotalCentavos: verCusto ? p.custoTotalCentavos : null, itens: p.itens.map((i) => ({ ...i, custoUnitarioCentavos: verCusto ? i.custoUnitarioCentavos : null })), pagamentos: undefined }))
  return { itens, proximoCursor: linhas.length > filtros.limite ? itens.at(-1)?.id ?? null : null }
}

export async function atualizarPedido(tenantId: string, ator: AtorDoPedido, id: string, dados: DadosAtualizarPedido) {
  const db = prismaDoTenant(tenantId), atual = await db.pedido.findFirst({ where: { id }, include: { itens: true } })
  if (!atual) throw naoEncontrado("Pedido")
  if (!podeEditarItens(atual.status)) throw new ErroDeNegocio(409, "PEDIDO_NAO_EDITAVEL", "O pedido só pode ser editado antes de entrar em produção.")
  const timezone = await db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
  validarData(dados.dataEntrega, timezone.timezone)
  const avisos = await exigirAvisosAceitos(tenantId, { data: dados.dataEntrega, pedidoId: id, itens: dados.itens.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })) }, dados.aceitarAvisos !== false)
  const produtos = await db.produto.findMany({ where: { id: { in: dados.itens.map((i) => i.produtoId) }, ativo: true }, select: selectCustoProduto })
  if (produtos.length !== new Set(dados.itens.map((i) => i.produtoId)).size) throw new ErroDeNegocio(422, "PRODUTO_INATIVO", "Um ou mais produtos não existem ou estão inativos.")
  garantirProdutosDoCliente(produtos, atual.clienteId)
  const existentes = new Map(atual.itens.map((i) => [i.produtoId, i]))
  const linhas = dados.itens.map((i) => {
    const p = produtos.find((x) => x.id === i.produtoId)!
    const anterior = existentes.get(i.produtoId)
    const custoDiretoUnitarioCentavos = anterior?.custoDiretoUnitarioCentavos ?? formatar(p.custoDiretoCentavos.toNumber())
    const custoIndiretoUnitarioCentavos = anterior?.custoIndiretoUnitarioCentavos ?? formatar(p.custoIndiretoCentavos.toNumber())
    return {
      ...i,
      nomeSnapshot: p.nome,
      precoUnitarioCentavos: anterior?.precoUnitarioCentavos ?? p.precoVendaCentavos,
      custoDiretoUnitarioCentavos,
      custoIndiretoUnitarioCentavos,
      custoUnitarioCentavos: anterior?.custoUnitarioCentavos ?? custoDiretoUnitarioCentavos + custoIndiretoUnitarioCentavos,
    }
  })
  const subtotal = subtotalDoPedido(linhas), desconto = dados.desconto ? descontoEmCentavos(dados.desconto, subtotal) : Math.min(atual.descontoCentavos, subtotal), total = totalDoPedido(subtotal, desconto, dados.taxaEntregaCentavos)
  const custoDireto = linhas.reduce((s, l) => s + l.quantidade * l.custoDiretoUnitarioCentavos, 0)
  const custoIndireto = linhas.reduce((s, l) => s + l.quantidade * l.custoIndiretoUnitarioCentavos, 0)
  if (desconto > 0) await validarAprovacao(tenantId, ator.papel, desconto, subtotal)
  await db.$transaction(async (tx) => {
    const contexto = tx as unknown as Prisma.TransactionClient
    await travarCapacidade(contexto, tenantId, daDataDoBanco(atual.dataEntrega), atual.itens.map((item) => item.produtoId))
    await travarCapacidade(contexto, tenantId, dados.dataEntrega, dados.itens.map((item) => item.produtoId))
    await tx.pedido.update({ where: { id }, data: { tipoEntrega: dados.tipoEntrega, dataEntrega: paraDataDoBanco(dados.dataEntrega as ISODateString), janelaInicio: dados.janelaInicio, janelaFim: dados.janelaFim, enderecoEntrega: dados.enderecoEntrega ?? undefined, taxaEntregaCentavos: dados.taxaEntregaCentavos, subtotalCentavos: subtotal, descontoCentavos: desconto, descontoMotivo: dados.desconto ? dados.descontoMotivo : atual.descontoMotivo, totalCentavos: total, custoDiretoCentavos: custoDireto, custoIndiretoCentavos: custoIndireto, custoTotalCentavos: custoDoPedido(linhas), observacoes: dados.observacoes } })
    await tx.pedidoItem.deleteMany({ where: { pedidoId: id } })
    await tx.pedidoItem.createMany({ data: linhas.map((i) => ({ tenantId, pedidoId: id, produtoId: i.produtoId, nomeSnapshot: i.nomeSnapshot, quantidade: i.quantidade, precoUnitarioCentavos: i.precoUnitarioCentavos, custoDiretoUnitarioCentavos: i.custoDiretoUnitarioCentavos, custoIndiretoUnitarioCentavos: i.custoIndiretoUnitarioCentavos, custoUnitarioCentavos: i.custoUnitarioCentavos, totalCentavos: i.quantidade * i.precoUnitarioCentavos, observacao: i.observacao })) })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "EDICAO", descricao: "Pedido editado", userId: ator.userId } })
    if (avisos.length) {
      await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "CAPACIDADE", descricao: `Aceito com avisos da agenda: ${avisos.map((aviso) => aviso.mensagem).join(" ")}`, userId: ator.userId } })
    }
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "ATUALIZAR" })
  if (desconto !== atual.descontoCentavos) await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "DESCONTO", antes: { descontoCentavos: atual.descontoCentavos }, depois: { descontoCentavos: desconto, motivo: dados.descontoMotivo ?? atual.descontoMotivo } })
}

export async function duplicarPedido(tenantId: string, ator: AtorDoPedido, id: string, dataEntrega: string) {
  const origem = await prismaDoTenant(tenantId).pedido.findFirst({ where: { id }, include: { itens: true } })
  if (!origem) throw naoEncontrado("Pedido")
  const timezone = await prismaDoTenant(tenantId).tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } }); validarData(dataEntrega, timezone.timezone)
  const ativos = await prismaDoTenant(tenantId).produto.findMany({ where: { id: { in: origem.itens.map((i) => i.produtoId) }, ativo: true }, select: { id: true } })
  const itens = origem.itens.filter((i) => ativos.some((a) => a.id === i.produtoId))
  if (!itens.length) throw new ErroDeNegocio(422, "SEM_PRODUTOS_ATIVOS", "Nenhum produto do pedido original está ativo.")
  return criarPedido(tenantId, ator, { clienteId: origem.clienteId, itens: itens.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade, observacao: i.observacao ?? undefined })), tipoEntrega: origem.tipoEntrega, dataEntrega, janelaInicio: origem.janelaInicio ?? undefined, janelaFim: origem.janelaFim ?? undefined, enderecoEntrega: origem.enderecoEntrega as DadosCriarPedido["enderecoEntrega"], taxaEntregaCentavos: origem.taxaEntregaCentavos, observacoes: origem.observacoes ?? undefined, confirmarAoCriar: false, aceitarAvisos: true })
}

export async function cancelarPedido(tenantId: string, ator: AtorDoPedido, id: string, motivo: string) {
  const db = prismaDoTenant(tenantId)
  const [pedido, tenant] = await Promise.all([
    db.pedido.findFirst({ where: { id }, select: { status: true, dataEntrega: true, itens: { select: { produtoId: true } } } }),
    db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } }),
  ])
  if (!pedido) throw naoEncontrado("Pedido")
  if (!podeCancelar(pedido.status)) throw new ErroDeNegocio(409, "CANCELAMENTO_NAO_PERMITIDO", "Este pedido não pode mais ser cancelado.")
  await db.$transaction(async (tx) => {
    await travarCapacidade(tx as unknown as Prisma.TransactionClient, tenantId, daDataDoBanco(pedido.dataEntrega), pedido.itens.map((item) => item.produtoId))
    const res = await tx.pedido.updateMany({ where: { id, status: pedido.status }, data: { status: "CANCELADO", canceladoMotivo: motivo, canceladoEm: new Date() } })
    if (!res.count) throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O status mudou em outra sessão. Atualize o pedido.")
    await movimentarProdutosDoPedido(tx, tenantId, ator.userId, id, true)
    await estornarConsumosDoPedido(
      tx as unknown as Parameters<typeof estornarConsumosDoPedido>[0],
      tenantId,
      id,
      ator.userId,
      tenant.timezone,
    )
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "STATUS", statusAnterior: pedido.status, statusNovo: "CANCELADO", descricao: motivo, userId: ator.userId } })
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "CANCELAR", depois: { motivo } })
}
