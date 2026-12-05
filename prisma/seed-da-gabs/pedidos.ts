import { hojeNoFuso, somarDias } from "../../lib/domain/datas"
import type { StatusPedido } from "../../lib/generated/prisma/enums"
import { prisma } from "../../lib/prisma"
import { esquemaCriarPedido } from "../../lib/schemas/pedido"
import { cancelarPedido, criarPedido, transicionarStatus } from "../../lib/services/pedidos"
import { registrarPagamento } from "../../lib/services/pagamentos-de-pedido"
import { CLIENTES_FIT, MARCA, PRODUTOS } from "./dados"

const DATA_DO_CONSENTIMENTO = new Date("2026-11-05T12:00:00.000Z")

const PERFIS_FIT: Record<string, {
  objetivo: string
  pesoKg: string
  alturaCm: number
  metaCalorias: number
  metaProteinaG: number
  metaCarboidratoG: number
  metaGorduraG: number
  restricoes: string[]
  preferencias: string[]
  observacoes: string
}> = {
  "Juliana Prado": {
    objetivo: "emagrecimento",
    pesoKg: "64.50",
    alturaCm: 168,
    metaCalorias: 1800,
    metaProteinaG: 130,
    metaCarboidratoG: 180,
    metaGorduraG: 55,
    restricoes: ["lactose"],
    preferencias: ["frango", "salada", "suco verde"],
    observacoes: "Prefere refeições leves no almoço e treina à noite.",
  },
  "Rafael Nunes": {
    objetivo: "hipertrofia",
    pesoKg: "82.30",
    alturaCm: 180,
    metaCalorias: 2800,
    metaProteinaG: 180,
    metaCarboidratoG: 320,
    metaGorduraG: 80,
    restricoes: [],
    preferencias: ["salmão", "batata-doce", "bowl"],
    observacoes: "Recebe a marmita no trabalho e prioriza alta proteína.",
  },
  "Bianca Rocha": {
    objetivo: "manutenção",
    pesoKg: "58.00",
    alturaCm: 162,
    metaCalorias: 2000,
    metaProteinaG: 90,
    metaCarboidratoG: 230,
    metaGorduraG: 65,
    restricoes: ["carne"],
    preferencias: ["tofu", "grão-de-bico", "quinoa"],
    observacoes: "Vegetariana; aceita ovo e laticínios.",
  },
}

export async function semearClientesFit(tenantId: string) {
  const ids = new Map<string, string>()
  for (const cliente of CLIENTES_FIT) {
    const salvo = await prisma.cliente.upsert({
      where: { tenantId_telefone: { tenantId, telefone: cliente.telefone } },
      create: {
        tenantId,
        nome: cliente.nome,
        telefone: cliente.telefone,
        email: cliente.email,
        origem: cliente.origem,
        tags: cliente.tags,
        aceitaMarketing: cliente.aceitaMarketing,
        observacoes: cliente.observacoes,
        consentimentoLgpdEm: DATA_DO_CONSENTIMENTO,
      },
      update: {
        nome: cliente.nome,
        email: cliente.email,
        origem: cliente.origem,
        tags: cliente.tags,
        aceitaMarketing: cliente.aceitaMarketing,
        observacoes: cliente.observacoes,
        ativo: true,
      },
      select: { id: true },
    })
    await prisma.clienteEndereco.deleteMany({ where: { tenantId, clienteId: salvo.id } })
    await prisma.clienteEndereco.createMany({
      data: cliente.enderecos.map((endereco) => ({ tenantId, clienteId: salvo.id, ...endereco })),
    })
    ids.set(cliente.nome, salvo.id)
  }
  return ids
}

export async function semearPerfisNutricionaisFit(tenantId: string, clientes: Map<string, string>) {
  for (const [nome, perfil] of Object.entries(PERFIS_FIT)) {
    const clienteId = clientes.get(nome)
    if (!clienteId) continue
    await prisma.clientePerfilNutricional.upsert({
      where: { clienteId },
      create: {
        tenantId,
        clienteId,
        ...perfil,
        consentimentoSensivelEm: DATA_DO_CONSENTIMENTO,
      },
      update: {
        ...perfil,
        consentimentoSensivelEm: DATA_DO_CONSENTIMENTO,
      },
    })
  }
}

export async function semearPedidosFit(
  tenantId: string,
  userId: string,
  clientes: Map<string, string>,
  produtos: Map<string, string>,
) {
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
  const hoje = hojeNoFuso(tenant.timezone)
  const ator = { userId, papel: "DONO" as const }
  const enderecoDeEntrega = {
    logradouro: "Rua Cardeal Arcoverde",
    numero: "2365",
    complemento: "Sala 42",
    bairro: "Pinheiros",
    cidade: "São Paulo",
    uf: "SP",
    cep: "05407-003",
  }

  const criar = async (marcador: string, cliente: string, itens: Array<[string, number]>, tipoEntrega: "RETIRADA" | "ENTREGA", dias: number) => {
    const dados = esquemaCriarPedido.parse({
      clienteId: clientes.get(cliente) as string,
      itens: itens.map(([nome, quantidade]) => ({ produtoId: produtos.get(nome) as string, quantidade })),
      tipoEntrega,
      dataEntrega: somarDias(hoje, dias),
      taxaEntregaCentavos: tipoEntrega === "ENTREGA" ? 900 : 0,
      ...(tipoEntrega === "ENTREGA" ? { enderecoEntrega: enderecoDeEntrega } : {}),
      observacoes: `${MARCA} ${marcador}`,
      confirmarAoCriar: false,
    })
    const existente = await prisma.pedido.findFirst({ where: { tenantId, observacoes: dados.observacoes }, select: { id: true } })
    if (existente) return existente
    return criarPedido(tenantId, ator, dados)
  }

  const garantirStatus = async (pedidoId: string, alvo: StatusPedido) => {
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

  const registrarPagamentoSePreciso = async (pedidoId: string, quitar: boolean) => {
    const pedido = await prisma.pedido.findFirst({
      where: { tenantId, id: pedidoId },
      include: { pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } } },
    })
    if (!pedido || pedido.status === "CANCELADO") return
    const pago = pedido.pagamentos.reduce((soma, pagamento) => soma + pagamento.valorCentavos, 0)
    const valor = quitar ? pedido.totalCentavos - pago : pago === 0 ? Math.min(500, pedido.totalCentavos) : 0
    if (valor > 0) await registrarPagamento(tenantId, ator, pedidoId, { metodo: "PIX", valorCentavos: valor })
  }

  const pendente = await criar("pedido fit pendente", "Juliana Prado", [[PRODUTOS.bowlDeFrango, 1], [PRODUTOS.sucoVerde, 1]], "RETIRADA", 2)

  const confirmado = await criar("pedido fit confirmado com pagamento parcial", "Rafael Nunes", [[PRODUTOS.marmitaDeSalmao, 2]], "ENTREGA", 2)
  await garantirStatus(confirmado.id, "CONFIRMADO")
  await registrarPagamentoSePreciso(confirmado.id, false)

  const emProducao = await criar("pedido fit em produção", "Bianca Rocha", [[PRODUTOS.saladaDeGraoDeBico, 1], [PRODUTOS.iogurteComGranola, 1]], "RETIRADA", 1)
  await garantirStatus(emProducao.id, "EM_PRODUCAO")

  const entregue = await criar("pedido fit entregue e pago", "Juliana Prado", [[PRODUTOS.panquecaDeBanana, 2], [PRODUTOS.sucoVerde, 2]], "ENTREGA", 0)
  await garantirStatus(entregue.id, "ENTREGUE")
  await registrarPagamentoSePreciso(entregue.id, true)

  const cancelado = await criar("pedido fit cancelado", "Rafael Nunes", [[PRODUTOS.sanduicheIntegral, 1]], "RETIRADA", 1)
  const estado = await prisma.pedido.findFirst({ where: { tenantId, id: cancelado.id }, select: { status: true } })
  if (estado && estado.status !== "CANCELADO") await cancelarPedido(tenantId, ator, cancelado.id, "Cancelamento do seed da Da Gabs")

  return { pendente, confirmado, emProducao, entregue, cancelado }
}

export async function semearEstoqueDeProdutosFit(tenantId: string, produtos: Map<string, string>) {
  await prisma.$transaction(async (tx) => {
    const saldos = await tx.estoqueProduto.createManyAndReturn({
      data: [...produtos.values()].map((produtoId) => ({ tenantId, produtoId, qtdeAtual: 8, qtdeMinima: 2 })),
      skipDuplicates: true,
      select: { produtoId: true, qtdeAtual: true },
    })
    if (!saldos.length) return
    await tx.loteEstoque.createMany({
      data: saldos.map(({ produtoId, qtdeAtual }) => ({
        tenantId, produtoId, tipoItem: "PRODUTO", quantidade: qtdeAtual, codigo: `SEED-${produtoId}`,
      })),
    })
  })
}
