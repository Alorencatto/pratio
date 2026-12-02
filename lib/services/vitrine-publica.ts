import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { selosComerciais, type SeloComercial } from "@/lib/domain/selos-nutricionais"
import { prazoLimite } from "@/lib/domain/cardapio"
import { cobrancaDoPedido, percentualDeSinal } from "@/lib/domain/sinal-do-pedido"
import { montarPixDoPedido } from "@/lib/domain/pix"
import { termosDaMarca } from "@/lib/domain/termos-de-marca"
import { naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { resolverTenantDoPedidoPublico, resolverTenantPublico } from "@/lib/tenant/tenant-publico"

const PRODUTO_PUBLICO = {
  id: true, nome: true, descricao: true, precoVendaCentavos: true, rotuloUnidadeVenda: true,
  exibirNutricional: true, porcaoQuantidade: true, porcaoUnidade: true, medidaCaseira: true,
  estadoAlergenico: true,
  alergenicosDetalhados: { select: { chave: true, estado: true } },
  calculoNutricional: { include: { nutrientes: { include: { nutriente: { select: { chave: true, nome: true } } }, orderBy: { nutriente: { ordem: "asc" } } } } },
} as const

type ProdutoPublico = {
  exibirNutricional: boolean
  porcaoQuantidade: { toString(): string } | null
  porcaoUnidade: string | null
  medidaCaseira: string | null
  estadoAlergenico: "PENDENTE" | "REVISADO"
  alergenicosDetalhados: Array<{ chave: string; estado: "CONTEM" | "PODE_CONTER" | "DESCONHECIDO" | "NAO_CONTEM" }>
  calculoNutricional: { estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"; nutrientes: Array<{ valorPorPorcao: { toString(): string } | null; unidade: string; estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"; nutriente: { chave: string; nome: string } }> } | null
}

function nutricaoPublica(produto: ProdutoPublico) {
  const calculo = produto.exibirNutricional && produto.calculoNutricional?.estado === "COMPLETO" ? produto.calculoNutricional : null
  if (!calculo) return null
  const proteina = calculo.nutrientes.find((item) => item.nutriente.chave === "proteinas")
  const selos: SeloComercial[] = selosComerciais({
    estadoCalculo: "COMPLETO",
    proteinaPorPorcao: proteina?.valorPorPorcao ? Number(proteina.valorPorPorcao.toString()) : null,
    estadoProteina: proteina?.estado ?? "DESCONHECIDO",
    estadoAlergenico: produto.estadoAlergenico,
    alergenicos: produto.alergenicosDetalhados,
  })
  const casas = (valor: { toString(): string } | null) => valor === null ? null : Number(valor.toString()).toFixed(3)
  return { porcaoQuantidade: casas(produto.porcaoQuantidade), porcaoUnidade: produto.porcaoUnidade, medidaCaseira: produto.medidaCaseira, selos, nutrientes: calculo.nutrientes.map((item) => ({ chave: item.nutriente.chave, nome: item.nutriente.nome, valor: casas(item.valorPorPorcao), unidade: item.unidade, estado: item.estado })) }
}

function alergenicosPublicos(produto: ProdutoPublico) {
  if (produto.estadoAlergenico !== "REVISADO") return { revisado: false, contem: [] as string[], podeConter: [] as string[] }
  return {
    revisado: true,
    contem: produto.alergenicosDetalhados.filter((item) => item.estado === "CONTEM").map((item) => item.chave),
    podeConter: produto.alergenicosDetalhados.filter((item) => item.estado === "PODE_CONTER").map((item) => item.chave),
  }
}

/** Dados mínimos de marca: usados por CSS, metadata e shell público sem calcular a vitrine. */
export async function obterMarcaPublica(slug: string) {
  const tenant = await resolverTenantPublico(slug)
  if (!tenant) return null
  return prismaDoTenant(tenant.id).tenant.findUnique({
    where: { id: tenant.id },
    select: { nome: true, descricao: true, logoUrl: true, corPrimaria: true, slug: true },
  })
}

/** Chave interna de mídia, usada apenas pela rota que entrega o arquivo local de desenvolvimento. */
export async function obterLogoPublico(slug: string) {
  const tenant = await resolverTenantPublico(slug)
  if (!tenant) return null
  return prismaDoTenant(tenant.id).tenant.findUnique({ where: { id: tenant.id }, select: { id: true, logoChave: true } })
}

export async function obterVitrinePublica(slug: string) {
  const tenant = await resolverTenantPublico(slug)
  if (!tenant) return null
  const db = prismaDoTenant(tenant.id)
  const negocioEncontrado = await db.tenant.findUniqueOrThrow({ where: { id: tenant.id }, select: {
    nome: true, slug: true, descricao: true, logoUrl: true, corPrimaria: true, tipoOperacao: true, termosPersonalizados: true,
    politicasComerciais: true, whatsapp: true,
    sinalPadraoPercentual: true, aceitaRetirada: true, aceitaEntrega: true, pedidoMinimoCentavos: true, taxaEntregaPadraoCentavos: true, timezone: true,
  } })
  const { termosPersonalizados, ...negocioSemTermos } = negocioEncontrado
  const negocio = { ...negocioSemTermos, termos: termosDaMarca(negocioEncontrado.tipoOperacao, termosPersonalizados) }
  const hoje = paraDataDoBanco(hojeNoFuso(negocio.timezone))
  const menu = await db.cardapio.findFirst({
    where: { publicado: true, dataFim: { gte: hoje } }, orderBy: [{ dataInicio: "asc" }, { createdAt: "desc" }],
    include: { itens: { where: { produto: { ativo: true } }, orderBy: [{ data: "asc" }, { ordem: "asc" }], include: { produto: { select: PRODUTO_PUBLICO } } } },
  })
  if (!menu) return { negocio, cardapio: null }
  const dataInicial = daDataDoBanco(menu.dataInicio) < daDataDoBanco(hoje) ? daDataDoBanco(hoje) : daDataDoBanco(menu.dataInicio)
  const disponibilidadeInicial = await obterDisponibilidadePublica(slug, dataInicial)
  const disponiveisPorItem = new Map(disponibilidadeInicial?.itens.map((item) => [item.cardapioItemId, item]) ?? [])
  return {
    negocio,
    cardapio: {
      id: menu.id, titulo: menu.titulo, tipo: menu.tipo, dataInicio: daDataDoBanco(menu.dataInicio), dataFim: daDataDoBanco(menu.dataFim), dataInicial,
      sinalPercentual: percentualDeSinal(menu.tipo, menu.sinalPercentual, negocio.sinalPadraoPercentual),
      corteEm: menu.corteEm?.toISOString() ?? null, mensagemTopo: menu.mensagemTopo,
      itens: menu.itens.filter((item) => !item.data || daDataDoBanco(item.data) === dataInicial).map((item) => ({ id: item.id, cardapioItemId: item.id, data: item.data ? daDataDoBanco(item.data) : null, produtoId: item.produto.id, nome: item.produto.nome, descricao: item.produto.descricao, unidade: item.produto.rotuloUnidadeVenda, precoCentavos: item.precoCentavos ?? item.produto.precoVendaCentavos, limiteQuantidade: item.limiteQuantidade, restantes: disponiveisPorItem.get(item.id)?.restantes ?? null, esgotado: disponiveisPorItem.get(item.id)?.esgotado ?? true, nutricao: nutricaoPublica(item.produto), alergenicos: alergenicosPublicos(item.produto) })),
    },
  }
}

export async function obterDisponibilidadePublica(slug: string, data: string) {
  const tenant = await resolverTenantPublico(slug)
  if (!tenant) return null
  const db = prismaDoTenant(tenant.id)
  const negocio = await db.tenant.findUniqueOrThrow({ where: { id: tenant.id }, select: { timezone: true, antecedenciaMinimaHoras: true, horarioCorte: true } })
  const dataBanco = paraDataDoBanco(data as ISODateString)
  const menu = await db.cardapio.findFirst({
    where: { publicado: true, dataInicio: { lte: dataBanco }, dataFim: { gte: dataBanco } },
    include: { itens: { where: { produto: { ativo: true }, OR: [{ data: null }, { data: dataBanco }] }, orderBy: [{ ordem: "asc" }, { id: "asc" }], include: { produto: { select: { ...PRODUTO_PUBLICO, capacidadeDiaria: true } } } } },
  })
  if (!menu) return null
  const itemIds = [...new Set(menu.itens.map((item) => item.produtoId))]
  const estoqueDiario = new Map<string, number>()
  await Promise.all(itemIds.map(async (produtoId) => {
    const soma = await db.pedidoItem.aggregate({
      where: { produtoId, pedido: { is: { tenantId: tenant.id, dataEntrega: dataBanco, status: { not: "CANCELADO" } } } },
      _sum: { quantidade: true },
    })
    estoqueDiario.set(produtoId, soma._sum.quantidade ?? 0)
  }))
  const prazo = prazoLimite(data, negocio, { corteEm: menu.corteEm })
  const encerrado = Date.now() > prazo.getTime()
  const itens = await Promise.all(menu.itens.map(async (item) => {
    const limites: number[] = []
    if (item.limiteQuantidade !== null) {
      const soma = await db.pedidoItem.aggregate({ where: { produtoId: item.produtoId, pedido: { is: { tenantId: tenant.id, cardapioId: menu.id, dataEntrega: dataBanco, status: { not: "CANCELADO" } } } }, _sum: { quantidade: true } })
      limites.push(Math.max(0, item.limiteQuantidade - (soma._sum.quantidade ?? 0)))
    }
    if (item.produto.capacidadeDiaria !== null) limites.push(Math.max(0, item.produto.capacidadeDiaria - (estoqueDiario.get(item.produtoId) ?? 0)))
    const restantes = limites.length ? Math.min(...limites) : null
    return {
      cardapioItemId: item.id, produtoId: item.produtoId, nome: item.produto.nome, unidade: item.produto.rotuloUnidadeVenda,
      precoCentavos: item.precoCentavos ?? item.produto.precoVendaCentavos, restantes: encerrado ? 0 : restantes, nutricao: nutricaoPublica(item.produto), alergenicos: alergenicosPublicos(item.produto),
      esgotado: encerrado || restantes === 0,
    }
  }))
  return { cardapioId: menu.id, data, prazoLimite: prazo.toISOString(), encerrado, itens }
}

export async function obterPedidoAcompanhado(token: string, slugEsperado?: string) {
  const tenant = await resolverTenantDoPedidoPublico(token)
  if (!tenant) return null
  const db = prismaDoTenant(tenant.id)
  const [pedido, negocio] = await Promise.all([db.pedido.findFirst({
    where: { publicToken: token },
    select: {
      numero: true, status: true, statusPagamento: true, dataEntrega: true, subtotalCentavos: true,
      descontoCentavos: true, taxaEntregaCentavos: true, totalCentavos: true, sinalCentavos: true, sinalPercentual: true,
      itens: { orderBy: { id: "asc" }, select: { nomeSnapshot: true, quantidade: true, precoUnitarioCentavos: true, totalCentavos: true } },
      eventos: { where: { tipo: "STATUS" }, orderBy: { createdAt: "asc" }, select: { statusNovo: true, createdAt: true } },
      pagamentos: { select: { valorCentavos: true, status: true } },
    },
  }), db.tenant.findUnique({
    where: { id: tenant.id },
    select: {
      chavePix: true, pixNomeRecebedor: true, pixCidadeRecebedor: true, slug: true, timezone: true, nome: true,
      logoUrl: true, corPrimaria: true, tipoOperacao: true, termosPersonalizados: true, politicasComerciais: true,
    },
  })])
  if (!pedido || (slugEsperado && negocio?.slug !== slugEsperado)) return null
  const { pagamentos, ...dadosDoPedido } = pedido
  // RF-311: Pix copia e cola do saldo exato. Só leitura: gerar o código não altera nenhum status (RF-305).
  const cobranca = cobrancaDoPedido(pedido.totalCentavos, pedido.sinalCentavos, pagamentos)
  const copiaECola = pedido.status === "CANCELADO" ? null : montarPixDoPedido({
    chavePix: negocio?.chavePix,
    nomeRecebedor: negocio?.pixNomeRecebedor,
    cidadeRecebedor: negocio?.pixCidadeRecebedor,
    saldoCentavos: cobranca.valorCentavos,
    numeroPedido: pedido.numero,
  })
  return {
    ...dadosDoPedido,
    chavePix: negocio?.chavePix ?? null,
    cobranca,
    pix: copiaECola ? { copiaECola, valorCentavos: cobranca.valorCentavos } : null,
    timezone: negocio?.timezone ?? "America/Sao_Paulo",
    negocio: negocio ? {
      nome: negocio.nome,
      logoUrl: negocio.logoUrl,
      corPrimaria: negocio.corPrimaria,
      politicasComerciais: negocio.politicasComerciais,
      termos: termosDaMarca(negocio.tipoOperacao, negocio.termosPersonalizados),
    } : null,
    dataEntrega: daDataDoBanco(pedido.dataEntrega),
  }
}

export async function buscarCardapioPublico(slug: string, id: string) {
  const tenant = await resolverTenantPublico(slug)
  if (!tenant) return null
  const menu = await prismaDoTenant(tenant.id).cardapio.findFirst({ where: { id, publicado: true }, select: { id: true } })
  if (!menu) return null
  return { tenantId: tenant.id, cardapioId: menu.id }
}

export async function exigirMenuPublico(slug: string) {
  const vitrine = await obterVitrinePublica(slug)
  if (!vitrine?.cardapio) throw naoEncontrado("Cardápio publicado")
  return vitrine
}
