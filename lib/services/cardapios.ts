import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosSalvarCardapio, FiltrosDeCardapios } from "@/lib/schemas/cardapio"
import { datasDoPeriodo, podePublicar } from "@/lib/domain/cardapio"
import { daDataDoBanco, paraDataDoBanco } from "@/lib/domain/datas"
import { formatarNutriente } from "@/lib/domain/formatacao"
import { produtoPodeIrAoCardapio } from "@/lib/domain/produto"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const incluirItens = { itens: { orderBy: [{ data: "asc" as const }, { ordem: "asc" as const }, { id: "asc" as const }], include: { produto: { select: { id: true, nome: true, descricao: true, precoVendaCentavos: true, ativo: true, capacidadeDiaria: true, rotuloUnidadeVenda: true } } } } }

function dadosItens(tenantId: string, dados: DadosSalvarCardapio) {
  return dados.itens.map((item, ordem) => ({
    tenantId,
    produtoId: item.produtoId,
    data: item.data ? paraDataDoBanco(item.data as `${number}-${number}-${number}`) : null,
    precoCentavos: item.precoCentavos ?? null,
    limiteQuantidade: item.limiteQuantidade ?? null,
    ordem,
  }))
}

async function validarProdutos(tenantId: string, produtoIds: string[]) {
  const ids = [...new Set(produtoIds)]
  if (!ids.length) return
  const encontrados = await prismaDoTenant(tenantId).produto.findMany({
    where: { id: { in: ids }, ativo: true },
    select: { id: true, clienteId: true },
  })
  if (encontrados.length !== ids.length) throw new ErroDeNegocio(422, "PRODUTO_INATIVO", "Selecione apenas produtos ativos deste negócio.")
  if (encontrados.some((p) => !produtoPodeIrAoCardapio(p.clienteId))) {
    throw new ErroDeNegocio(422, "PRODUTO_PERSONALIZADO", "Produto personalizado não pode ir para o cardápio.")
  }
}

export async function listarCardapios(tenantId: string, filtros: FiltrosDeCardapios = { publicado: "todos", limite: 50 }) {
  const db = prismaDoTenant(tenantId)
  const where = {
    ...(filtros.busca ? { titulo: { contains: filtros.busca, mode: "insensitive" as const } } : {}),
    ...(filtros.publicado === "true" ? { publicado: true } : filtros.publicado === "false" ? { publicado: false } : {}),
  }
  if (filtros.cursor && !await db.cardapio.findFirst({ where: { ...where, id: filtros.cursor }, select: { id: true } })) {
    throw naoEncontrado("Cardápio")
  }
  const registros = await db.cardapio.findMany({
    where,
    orderBy: [{ dataInicio: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    include: { _count: { select: { itens: true, pedidos: true } } },
  })
  const itens = registros.slice(0, filtros.limite)
  return { itens, proximoCursor: registros.length > filtros.limite ? itens.at(-1)?.id ?? null : null }
}

export function serializarLinhaCardapio(menu: {
  id: string
  titulo: string
  tipo: string
  dataInicio: Date
  dataFim: Date
  publicado: boolean
  _count: { itens: number; pedidos: number }
}) {
  return {
    id: menu.id,
    titulo: menu.titulo,
    tipo: menu.tipo,
    dataInicio: daDataDoBanco(menu.dataInicio),
    dataFim: daDataDoBanco(menu.dataFim),
    publicado: menu.publicado,
    totalItens: menu._count.itens,
    totalPedidos: menu._count.pedidos,
  }
}

export async function listarProdutosParaCardapio(tenantId: string) {
  const produtos = await prismaDoTenant(tenantId).produto.findMany({
    where: { ativo: true, clienteId: null }, orderBy: { nome: "asc" },
    select: {
      id: true, nome: true, descricao: true, precoVendaCentavos: true, capacidadeDiaria: true, rotuloUnidadeVenda: true,
      calculoNutricional: { select: { estado: true, nutrientes: { where: { nutriente: { chave: { in: ["calorias", "proteinas", "carboidratos", "gorduras"] } } }, select: { valorPorPorcao: true, estado: true, unidade: true, nutriente: { select: { nome: true } } } } } },
    },
  })
  return produtos.map((produto) => ({
    id: produto.id,
    nome: produto.nome,
    descricao: produto.descricao,
    precoVendaCentavos: produto.precoVendaCentavos,
    capacidadeDiaria: produto.capacidadeDiaria,
    rotuloUnidadeVenda: produto.rotuloUnidadeVenda,
    nutricao: produto.calculoNutricional ? {
      estado: produto.calculoNutricional.estado,
      resumo: produto.calculoNutricional.nutrientes
        .filter((item) => item.estado === "CONHECIDO" && item.valorPorPorcao)
        .map((item) => `${item.nutriente.nome} ${formatarNutriente(item.valorPorPorcao!.toString(), item.unidade)}`)
        .join(" · ") || "sem macros conhecidos",
    } : null,
  }))
}

export async function obterCardapio(tenantId: string, id: string) {
  return prismaDoTenant(tenantId).cardapio.findFirst({ where: { id }, include: incluirItens })
}

export async function criarCardapio(tenantId: string, userId: string, dados: DadosSalvarCardapio) {
  await validarProdutos(tenantId, dados.itens.map((item) => item.produtoId))
  const db = prismaDoTenant(tenantId)
  const menu = await db.cardapio.create({
    data: {
      tenantId, titulo: dados.titulo, tipo: dados.tipo,
      dataInicio: paraDataDoBanco(dados.dataInicio as `${number}-${number}-${number}`),
      dataFim: paraDataDoBanco(dados.dataFim as `${number}-${number}-${number}`),
      corteEm: dados.corteEm ? new Date(dados.corteEm) : null,
      sinalPercentual: dados.tipo === "ENCOMENDA" ? dados.sinalPercentual : null,
      mensagemTopo: dados.mensagemTopo || null,
      itens: { create: dadosItens(tenantId, dados) },
    }, select: { id: true },
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Cardapio", entidadeId: menu.id, acao: "CRIAR" })
  return menu
}

export async function atualizarCardapio(tenantId: string, userId: string, id: string, dados: DadosSalvarCardapio) {
  const db = prismaDoTenant(tenantId)
  const anterior = await db.cardapio.findFirst({ where: { id }, select: { id: true, publicado: true } })
  if (!anterior) throw naoEncontrado("Cardápio")
  if (anterior.publicado) throw new ErroDeNegocio(409, "DESPUBLIQUE_PARA_EDITAR", "Despublique o cardápio antes de editar.")
  await validarProdutos(tenantId, dados.itens.map((item) => item.produtoId))
  await db.$transaction(async (tx) => {
    await tx.cardapio.update({ where: { id }, data: {
      titulo: dados.titulo, tipo: dados.tipo,
      dataInicio: paraDataDoBanco(dados.dataInicio as `${number}-${number}-${number}`),
      dataFim: paraDataDoBanco(dados.dataFim as `${number}-${number}-${number}`),
      corteEm: dados.corteEm ? new Date(dados.corteEm) : null,
      sinalPercentual: dados.tipo === "ENCOMENDA" ? dados.sinalPercentual : null,
      mensagemTopo: dados.mensagemTopo || null,
    } })
    await tx.cardapioItem.deleteMany({ where: { cardapioId: id } })
    if (dados.itens.length) await tx.cardapioItem.createMany({ data: dadosItens(tenantId, dados).map((item) => ({ ...item, cardapioId: id })) })
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Cardapio", entidadeId: id, acao: "ATUALIZAR" })
}

export async function publicarCardapio(tenantId: string, userId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  const [menu, negocio] = await Promise.all([
    db.cardapio.findFirst({ where: { id }, include: { itens: { select: { produtoId: true } } } }),
    db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } }),
  ])
  if (!menu) throw naoEncontrado("Cardápio")
  if (!podePublicar(menu.tipo, menu.itens.length, daDataDoBanco(menu.dataInicio), daDataDoBanco(menu.dataFim), negocio.timezone)) {
    throw new ErroDeNegocio(422, "CARDAPIO_NAO_PUBLICAVEL", "Informe itens ativos e um período futuro válido para publicar.")
  }
  await validarProdutos(tenantId, menu.itens.map((item) => item.produtoId))
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('cardapio-publicacao'), hashtext(${tenantId})) IS NULL AS bloqueado`
    const sobreposto = await tx.cardapio.findFirst({ where: { publicado: true, id: { not: id }, dataInicio: { lte: menu.dataFim }, dataFim: { gte: menu.dataInicio } }, select: { id: true } })
    if (sobreposto) throw new ErroDeNegocio(409, "PERIODO_PUBLICADO_EM_USO", "Já existe outro cardápio publicado nesse período. Despublique-o ou escolha outras datas.")
    await tx.cardapio.update({ where: { id }, data: { publicado: true, publicadoEm: new Date() } })
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Cardapio", entidadeId: id, acao: "PUBLICAR", depois: { eventoProduto: "cardapio_publicado", canal: "PAINEL" } })
}

export async function despublicarCardapio(tenantId: string, userId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  const menu = await db.cardapio.findFirst({ where: { id }, select: { id: true, publicado: true } })
  if (!menu) throw naoEncontrado("Cardápio")
  if (!menu.publicado) return
  await db.cardapio.update({ where: { id }, data: { publicado: false } })
  await registrarAuditoria({ tenantId, userId, entidade: "Cardapio", entidadeId: id, acao: "DESPUBLICAR" })
}

export async function copiarCardapio(tenantId: string, userId: string, id: string, novaDataInicio?: string) {
  const db = prismaDoTenant(tenantId)
  const origem = await db.cardapio.findFirst({ where: { id }, include: { itens: true } })
  if (!origem) throw naoEncontrado("Cardápio")
  const inicioAntigo = daDataDoBanco(origem.dataInicio), fimAntigo = daDataDoBanco(origem.dataFim)
  const inicioNovo = novaDataInicio ?? new Date(paraDataDoBanco(fimAntigo).getTime() + 86_400_000).toISOString().slice(0, 10)
  const dias = datasDoPeriodo(inicioAntigo, fimAntigo).length
  const datasNovas = datasDoPeriodo(inicioNovo as `${number}-${number}-${number}`, new Date(paraDataDoBanco(inicioNovo as `${number}-${number}-${number}`).getTime() + (dias - 1) * 86_400_000).toISOString().slice(0, 10) as `${number}-${number}-${number}`)
  const deslocamento = paraDataDoBanco(inicioNovo as `${number}-${number}-${number}`).getTime() - origem.dataInicio.getTime()
  const copia = await db.cardapio.create({ data: {
    tenantId, titulo: `${origem.titulo} (cópia)`, tipo: origem.tipo,
    dataInicio: paraDataDoBanco(inicioNovo as `${number}-${number}-${number}`),
    dataFim: paraDataDoBanco(datasNovas.at(-1)!), mensagemTopo: origem.mensagemTopo, sinalPercentual: origem.sinalPercentual,
    itens: { create: origem.itens.map((item) => ({ tenantId, produtoId: item.produtoId, data: item.data ? new Date(item.data.getTime() + deslocamento) : null, precoCentavos: item.precoCentavos, limiteQuantidade: item.limiteQuantidade, ordem: item.ordem })) },
  }, select: { id: true } })
  await registrarAuditoria({ tenantId, userId, entidade: "Cardapio", entidadeId: copia.id, acao: "COPIAR", depois: { cardapioOrigemId: id } })
  return copia
}

export async function excluirCardapio(tenantId: string, userId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  const menu = await db.cardapio.findFirst({ where: { id }, select: { id: true, publicado: true } })
  if (!menu) throw naoEncontrado("Cardápio")
  if (menu.publicado) throw new ErroDeNegocio(409, "DESPUBLIQUE_PARA_EXCLUIR", "Despublique o cardápio antes de excluí-lo.")
  await db.cardapio.delete({ where: { id } })
  await registrarAuditoria({ tenantId, userId, entidade: "Cardapio", entidadeId: id, acao: "EXCLUIR" })
}
