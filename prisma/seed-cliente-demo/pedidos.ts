import { hojeNoFuso, paraDataDoBanco, type ISODateString } from "../../lib/domain/datas"
import { ErroDeNegocio } from "../../lib/http/erros"
import { esquemaCriarPedido } from "../../lib/schemas/pedido"
import type { DadosSalvarCardapio } from "../../lib/schemas/cardapio"
import type { StatusPedido } from "../../lib/generated/prisma/enums"
import { prisma } from "../../lib/prisma"
import { atualizarCardapio, criarCardapio, despublicarCardapio, publicarCardapio } from "../../lib/services/cardapios"
import { cancelarPedido, criarPedido, transicionarStatus } from "../../lib/services/pedidos"
import { registrarPagamento } from "../../lib/services/pagamentos-de-pedido"
import { adicionarDias, MARCA, nomes, TITULO_CARDAPIO, type AtorDemo } from "./dados"

async function encontrarSemanaLivre(tenantId: string, timezone: string, ignorarId?: string) {
  const amanha = adicionarDias(hojeNoFuso(timezone), 1)
  for (let semana = 0; semana < 52; semana += 1) {
    const inicio = adicionarDias(amanha, semana * 7)
    const fim = adicionarDias(inicio, 6)
    const sobreposto = await prisma.cardapio.findFirst({
      where: {
        tenantId,
        publicado: true,
        ...(ignorarId ? { id: { not: ignorarId } } : {}),
        dataInicio: { lte: paraDataDoBanco(fim as ISODateString) },
        dataFim: { gte: paraDataDoBanco(inicio as ISODateString) },
      },
      select: { id: true },
    })
    if (!sobreposto) return { inicio, fim }
  }
  return null
}

export async function semearCardapio(tenantId: string, userId: string, timezone: string, produtos: Map<string, string>) {
  const existente = await prisma.cardapio.findFirst({ where: { tenantId, titulo: TITULO_CARDAPIO }, select: { id: true, publicado: true } })
  const periodo = await encontrarSemanaLivre(tenantId, timezone, existente?.id)
  const inicio = periodo?.inicio ?? adicionarDias(hojeNoFuso(timezone), 1)
  const fim = periodo?.fim ?? adicionarDias(inicio, 6)
  const dados: DadosSalvarCardapio = {
    titulo: TITULO_CARDAPIO,
    tipo: "SEMANA",
    dataInicio: inicio,
    dataFim: fim,
    corteEm: null,
    mensagemTopo: "Feito em pequenos lotes. Encomende seus doces favoritos.",
    itens: [
      { produtoId: produtos.get(nomes.brownieIndividual)!, limiteQuantidade: 100 },
      { produtoId: produtos.get(nomes.brownieFamilia)!, limiteQuantidade: 30 },
      { produtoId: produtos.get(nomes.caixaBrownies)!, limiteQuantidade: 20 },
    ],
  }

  let cardapioId: string
  if (existente) {
    if (existente.publicado) await despublicarCardapio(tenantId, userId, existente.id)
    await atualizarCardapio(tenantId, userId, existente.id, dados)
    cardapioId = existente.id
  } else {
    cardapioId = (await criarCardapio(tenantId, userId, dados)).id
  }

  if (!periodo) {
    console.warn("Não encontrei uma semana livre para publicar o cardápio de demonstração; ele foi mantido como rascunho.")
    return { id: cardapioId, publicado: false }
  }
  try {
    await publicarCardapio(tenantId, userId, cardapioId)
    return { id: cardapioId, publicado: true }
  } catch (erro) {
    if (erro instanceof ErroDeNegocio && erro.code === "PERIODO_PUBLICADO_EM_USO") {
      console.warn("Outro cardápio ocupou o período durante o seed; o cardápio de demonstração permaneceu como rascunho.")
      return { id: cardapioId, publicado: false }
    }
    throw erro
  }
}

async function obterOuCriarPedido(tenantId: string, userId: string, dados: ReturnType<typeof esquemaCriarPedido.parse>) {
  const existente = await prisma.pedido.findFirst({ where: { tenantId, observacoes: dados.observacoes }, select: { id: true } })
  if (existente) return existente
  return criarPedido(tenantId, { userId, papel: "DONO" }, dados)
}

async function garantirStatus(tenantId: string, ator: AtorDemo, pedidoId: string, alvo: StatusPedido) {
  const pedido = await prisma.pedido.findFirst({ where: { tenantId, id: pedidoId }, select: { status: true, tipoEntrega: true } })
  if (!pedido || pedido.status === "CANCELADO") return
  const fluxo: StatusPedido[] = pedido.tipoEntrega === "ENTREGA"
    ? ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]
    : ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "ENTREGUE"]
  const atual = fluxo.indexOf(pedido.status)
  const destino = fluxo.indexOf(alvo)
  if (atual < 0 || destino < atual) return
  for (const proximo of fluxo.slice(atual + 1, destino + 1)) {
    await transicionarStatus(tenantId, ator, pedidoId, proximo)
  }
}

async function criarPedidoDemo(tenantId: string, ator: AtorDemo, clienteId: string, produtoId: string, identificador: string, tipoEntrega: "RETIRADA" | "ENTREGA") {
  const timezone = (await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })).timezone
  const dados = esquemaCriarPedido.parse({
    clienteId,
    itens: [{ produtoId, quantidade: 1 }],
    tipoEntrega,
    dataEntrega: adicionarDias(hojeNoFuso(timezone), 2),
    taxaEntregaCentavos: tipoEntrega === "ENTREGA" ? 800 : 0,
    ...(tipoEntrega === "ENTREGA" ? { enderecoEntrega: { logradouro: "Rua de Demonstração", numero: "100", bairro: "Centro", cidade: "São Paulo", uf: "SP" } } : {}),
    observacoes: `${MARCA} ${identificador}`,
    confirmarAoCriar: false,
  })
  return obterOuCriarPedido(tenantId, ator.userId, dados)
}

async function registrarPagamentoSePreciso(tenantId: string, ator: AtorDemo, pedidoId: string, quitar: boolean) {
  const pedido = await prisma.pedido.findFirst({
    where: { tenantId, id: pedidoId },
    include: { pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } } },
  })
  if (!pedido || pedido.status === "CANCELADO") return
  const pago = pedido.pagamentos.reduce((soma, pagamento) => soma + pagamento.valorCentavos, 0)
  const valor = quitar ? pedido.totalCentavos - pago : pago === 0 ? Math.min(500, pedido.totalCentavos) : 0
  if (valor > 0) await registrarPagamento(tenantId, ator, pedidoId, { metodo: "PIX", valorCentavos: valor })
}

export async function semearPedidos(tenantId: string, userId: string, clienteId: string, produtos: Map<string, string>) {
  const ator: AtorDemo = { userId, papel: "DONO" }
  const brownie = produtos.get(nomes.brownieIndividual)!
  const familia = produtos.get(nomes.brownieFamilia)!

  const pendente = await criarPedidoDemo(tenantId, ator, clienteId, brownie, "pedido manual pendente", "RETIRADA")
  const emProducao = await criarPedidoDemo(tenantId, ator, clienteId, brownie, "pedido em produção", "RETIRADA")
  await garantirStatus(tenantId, ator, emProducao.id, "EM_PRODUCAO")

  const pronto = await criarPedidoDemo(tenantId, ator, clienteId, familia, "entrega pronta para despacho", "ENTREGA")
  await garantirStatus(tenantId, ator, pronto.id, "PRONTO")

  const parcial = await criarPedidoDemo(tenantId, ator, clienteId, familia, "pedido com pagamento parcial", "RETIRADA")
  await garantirStatus(tenantId, ator, parcial.id, "CONFIRMADO")
  await registrarPagamentoSePreciso(tenantId, ator, parcial.id, false)

  const entregue = await criarPedidoDemo(tenantId, ator, clienteId, brownie, "pedido entregue e pago", "RETIRADA")
  await garantirStatus(tenantId, ator, entregue.id, "ENTREGUE")
  await registrarPagamentoSePreciso(tenantId, ator, entregue.id, true)

  const cancelado = await criarPedidoDemo(tenantId, ator, clienteId, brownie, "pedido cancelado", "RETIRADA")
  const estadoCancelado = await prisma.pedido.findFirst({ where: { tenantId, id: cancelado.id }, select: { status: true } })
  if (estadoCancelado && estadoCancelado.status !== "CANCELADO") {
    await cancelarPedido(tenantId, ator, cancelado.id, "Cancelamento de demonstração")
  }
  return { pendente, emProducao, pronto, parcial, entregue, cancelado }
}
