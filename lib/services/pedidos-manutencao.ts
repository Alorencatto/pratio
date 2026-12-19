import type { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { podeCancelar, podeEditarItens } from "@/lib/domain/status-pedido"
import { custoDoPedido, descontoEmCentavos, descontoExigeAprovacao, subtotalDoPedido, totalDoPedido } from "@/lib/domain/pedido"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { produtoDisponivelParaCliente } from "@/lib/domain/produto"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosAtualizarPedido, DadosCriarPedido } from "@/lib/schemas/pedido"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { movimentarProdutosDoPedido } from "@/lib/services/estoque-produtos"
import { estornarConsumosDoPedido } from "@/lib/services/pacotes"
import { exigirAvisosAceitos } from "@/lib/services/agenda"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import {
  type AtorDoPedido,
  criarPedido,
  travarCapacidade,
} from "@/lib/services/pedidos"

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
    throw new ErroDeNegocio(422, "PRODUTO_DE_OUTRO_CLIENTE", "Este produto é personalizado de outro cliente e não pode entrar neste pedido.")
  }
}
const selectCustoProduto = {
  id: true, nome: true, clienteId: true, precoVendaCentavos: true, custoTotalCentavos: true, custoDiretoCentavos: true, custoIndiretoCentavos: true,
} as const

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

export async function cancelarPedidoNaTransacao(
  tx: TransacaoDoTenant,
  tenantId: string,
  ator: AtorDoPedido,
  id: string,
  motivo: string,
  opcoes?: { origemCanal?: boolean; statusEsperado?: string },
) {
  const [pedido, tenant] = await Promise.all([
    tx.pedido.findFirst({ where: { id }, select: { status: true, dataEntrega: true, canal: true, itens: { select: { produtoId: true } } } }),
    tx.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } }),
  ])
  if (!pedido) throw naoEncontrado("Pedido")
  if (opcoes?.statusEsperado && pedido.status !== opcoes.statusEsperado) {
    throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O status mudou em outra sessão. Atualize o pedido.")
  }
  if (pedido.canal === "IFOOD" && !opcoes?.origemCanal) {
    throw new ErroDeNegocio(
      409,
      "CONTROLADO_PELO_CANAL",
      "Cancelamento de pedido iFood deve ser feito pela ação do canal (ou pelo app iFood).",
    )
  }
  if (!podeCancelar(pedido.status)) throw new ErroDeNegocio(409, "CANCELAMENTO_NAO_PERMITIDO", "Este pedido não pode mais ser cancelado.")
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
  return { statusAnterior: pedido.status }
}

export async function cancelarPedido(
  tenantId: string,
  ator: AtorDoPedido,
  id: string,
  motivo: string,
  opcoes?: { origemCanal?: boolean },
) {
  const db = prismaDoTenant(tenantId)
  await db.$transaction(async (tx) => {
    await cancelarPedidoNaTransacao(tx, tenantId, ator, id, motivo, opcoes)
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "CANCELAR", depois: { motivo } })
}
