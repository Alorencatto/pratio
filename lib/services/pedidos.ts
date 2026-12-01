import { calcularSinal, percentualDeSinal } from "@/lib/domain/sinal-do-pedido"
import { createHash, randomBytes } from "node:crypto"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { ehRetrocesso, podeCancelar, podeEditarItens, podeTransicionar } from "@/lib/domain/status-pedido"
import { custoDoPedido, descontoEmCentavos, descontoExigeAprovacao, margemDoPedido, subtotalDoPedido, taxasDePagamento, totalDoPedido } from "@/lib/domain/pedido"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { prazoLimite } from "@/lib/domain/cardapio"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosAtualizarPedido, DadosCriarPedido, FiltrosDePedidos } from "@/lib/schemas/pedido"
import type { DadosCheckoutPublico } from "@/lib/schemas/cardapio"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { VERSAO_TERMOS_LGPD } from "@/lib/services/clientes"
import { proximoNumero } from "@/lib/services/contador-sequencial"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

type Ator = { userId: string | null; papel: PapelMembro }
type OpcaoPreco = { sinalPercentual?: number; canal?: "MANUAL" | "VITRINE"; cardapioId?: string; precos?: Record<string, number>; chaveIdempotencia?: string; hashIdempotencia?: string }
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
function dadosFinanceiros(dados: Pick<DadosCriarPedido, "itens" | "taxaEntregaCentavos" | "desconto">, produtos: { id: string; precoVendaCentavos: number; custoTotalCentavos: Prisma.Decimal; nome: string }[]) {
  const mapa = new Map(produtos.map((p) => [p.id, p]))
  const linhas = dados.itens.map((i) => { const p = mapa.get(i.produtoId); if (!p) throw naoEncontrado("Produto"); return { ...i, nomeSnapshot: p.nome, precoUnitarioCentavos: p.precoVendaCentavos, custoUnitarioCentavos: formatar(p.custoTotalCentavos.toNumber()) } })
  const subtotal = subtotalDoPedido(linhas)
  const desconto = dados.desconto ? descontoEmCentavos(dados.desconto, subtotal) : 0
  const total = totalDoPedido(subtotal, desconto, dados.taxaEntregaCentavos)
  const custo = custoDoPedido(linhas)
  return { linhas, subtotal, desconto, total, custo }
}
async function criarPedidoNaTransacao(tx: Prisma.TransactionClient, tenantId: string, ator: Ator, dados: DadosCriarPedido | DadosAtualizarPedido, extras: { clienteId: string; confirmar: boolean; motivoDesconto?: string }, opcoes: OpcaoPreco = {}) {
  const numero = await proximoNumero(tenantId, "pedido", tx)
  const produtos = await tx.produto.findMany({ where: { id: { in: dados.itens.map((i) => i.produtoId) }, ativo: true }, select: { id: true, nome: true, precoVendaCentavos: true, custoTotalCentavos: true } })
  if (produtos.length !== new Set(dados.itens.map((i) => i.produtoId)).size) throw new ErroDeNegocio(422, "PRODUTO_INATIVO", "Um ou mais produtos não existem ou estão inativos.")
  const snapshot = dadosFinanceiros(dados, produtos).linhas.map((i) => ({ ...i, precoUnitarioCentavos: opcoes.precos?.[i.produtoId] ?? i.precoUnitarioCentavos, totalCentavos: Math.round(i.quantidade * (opcoes.precos?.[i.produtoId] ?? i.precoUnitarioCentavos)) }))
  const subtotal = subtotalDoPedido(snapshot), desconto = dados.desconto ? descontoEmCentavos(dados.desconto, subtotal) : 0
  const total = totalDoPedido(subtotal, desconto, dados.taxaEntregaCentavos), custo = custoDoPedido(snapshot)
  const sinalPercentual = opcoes.sinalPercentual ?? 0
  const sinalCentavos = calcularSinal(total, sinalPercentual)
  const pedido = await tx.pedido.create({ data: { tenantId, numero, sinalPercentual, sinalCentavos, clienteId: extras.clienteId, cardapioId: opcoes.cardapioId, canal: opcoes.canal ?? "MANUAL", tipoEntrega: dados.tipoEntrega, dataEntrega: paraDataDoBanco(dados.dataEntrega as ISODateString), janelaInicio: dados.janelaInicio, janelaFim: dados.janelaFim, enderecoEntrega: dados.enderecoEntrega ?? undefined, subtotalCentavos: subtotal, descontoCentavos: desconto, descontoMotivo: extras.motivoDesconto, taxaEntregaCentavos: dados.taxaEntregaCentavos, totalCentavos: total, statusPagamento: total === 0 ? "PAGO" : "PENDENTE", custoTotalCentavos: custo, observacoes: dados.observacoes, criadoPorId: ator.userId, publicToken: randomBytes(24).toString("base64url"), chaveIdempotencia: opcoes.chaveIdempotencia, hashIdempotencia: opcoes.hashIdempotencia }, select: { sinalPercentual: true, sinalCentavos: true, id: true, numero: true, subtotalCentavos: true, descontoCentavos: true, publicToken: true, totalCentavos: true } })
  await tx.pedidoItem.createMany({ data: snapshot.map((i) => ({ tenantId, pedidoId: pedido.id, produtoId: i.produtoId, nomeSnapshot: i.nomeSnapshot, quantidade: i.quantidade, precoUnitarioCentavos: i.precoUnitarioCentavos, custoUnitarioCentavos: i.custoUnitarioCentavos, totalCentavos: i.totalCentavos, observacao: i.observacao })) })
  await tx.pedidoEvento.create({ data: { tenantId, pedidoId: pedido.id, tipo: "STATUS", statusNovo: "PENDENTE", descricao: "Pedido criado", userId: ator.userId } })
  if (desconto > 0) await validarAprovacao(tenantId, ator.papel, desconto, subtotal)
  if (extras.confirmar) {
    const permissao = podeTransicionar("PENDENTE", "CONFIRMADO", dados.tipoEntrega, ator.papel)
    if (!permissao.ok) throw new ErroDeNegocio(403, permissao.code, permissao.motivo)
    await tx.pedido.update({ where: { id: pedido.id }, data: { status: "CONFIRMADO" } })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: pedido.id, tipo: "STATUS", statusAnterior: "PENDENTE", statusNovo: "CONFIRMADO", descricao: "Pedido confirmado na criação", userId: ator.userId } })
  }
  return pedido
}

export async function criarPedido(tenantId: string, ator: Ator, dados: DadosCriarPedido, opcoes: OpcaoPreco = {}) {
  validarData(dados.dataEntrega, (await prismaDoTenant(tenantId).tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })).timezone)
  const cliente = await prismaDoTenant(tenantId).cliente.findFirst({ where: { id: dados.clienteId, ativo: true }, select: { id: true } })
  if (!cliente) throw naoEncontrado("Cliente")
  const pedido = await prismaDoTenant(tenantId).$transaction(async (transacao) => {
    const tx = transacao as unknown as Prisma.TransactionClient
    await travarCapacidade(tx, tenantId, dados.dataEntrega, dados.itens.map((item) => item.produtoId))
    return criarPedidoNaTransacao(tx, tenantId, ator, dados, { clienteId: dados.clienteId, confirmar: dados.confirmarAoCriar, motivoDesconto: dados.descontoMotivo }, opcoes)
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: pedido.id, acao: "CRIAR" })
  if (dados.desconto) await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: pedido.id, acao: "DESCONTO", depois: { descontoCentavos: pedido.descontoCentavos, motivo: dados.descontoMotivo } })
  return pedido
}

async function travarCapacidade(tx: Prisma.TransactionClient, tenantId: string, data: string, produtoIds: string[]) {
  for (const produtoId of [...new Set(produtoIds)].sort()) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`pratio:${tenantId}`}), hashtext(${`${produtoId}:${data}`})) IS NULL AS bloqueado`
  }
}

function hashDoCheckout(cardapioId: string, dados: DadosCheckoutPublico): string {
  const canonico = { ...dados, itens: [...dados.itens].sort((a, b) => a.cardapioItemId.localeCompare(b.cardapioItemId)) }
  return createHash("sha256").update(JSON.stringify({ ...canonico, cardapioId })).digest("hex")
}

async function pedidoExistentePorChave(tenantId: string, chave: string, hash: string) {
  const existente = await prismaDoTenant(tenantId).pedido.findFirst({ where: { chaveIdempotencia: chave }, select: { sinalPercentual: true, sinalCentavos: true, id: true, numero: true, totalCentavos: true, publicToken: true, hashIdempotencia: true } })
  if (existente && existente.hashIdempotencia !== hash) throw new ErroDeNegocio(409, "CHAVE_IDEMPOTENCIA_REUTILIZADA", "Esta chave já foi usada em outro pedido.")
  return existente
}

/** Valida e reserva a capacidade do cardápio no mesmo commit que grava o pedido. */
export async function criarPedidoDaVitrine(tenantId: string, cardapioId: string, chaveIdempotencia: string, dados: DadosCheckoutPublico) {
  const db = prismaDoTenant(tenantId)
  const hashIdempotencia = hashDoCheckout(cardapioId, dados)
  const repetido = await pedidoExistentePorChave(tenantId, chaveIdempotencia, hashIdempotencia)
  if (repetido) return { pedido: repetido, chavePix: (await db.tenant.findUnique({ where: { id: tenantId }, select: { chavePix: true } }))?.chavePix ?? null, repetido: true }

  const [menu, negocio] = await Promise.all([
    db.cardapio.findFirst({ where: { id: cardapioId, publicado: true }, include: { itens: { include: { produto: { select: { id: true, nome: true, ativo: true, precoVendaCentavos: true } } } } } }),
    db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { sinalPadraoPercentual: true, id: true, timezone: true, aceitaRetirada: true, aceitaEntrega: true, taxaEntregaPadraoCentavos: true, pedidoMinimoCentavos: true, antecedenciaMinimaHoras: true, horarioCorte: true, chavePix: true } }),
  ])
  if (!menu) throw naoEncontrado("Cardápio publicado")
  const data = dados.dataEntrega
  if (data < daDataDoBanco(menu.dataInicio) || data > daDataDoBanco(menu.dataFim)) throw new ErroDeNegocio(422, "DATA_FORA_DO_CARDAPIO", "Escolha uma data dentro do período do cardápio.")
  const itens = dados.itens.map((linha) => {
    const item = menu.itens.find((candidato) => candidato.id === linha.cardapioItemId && (!candidato.data || daDataDoBanco(candidato.data) === data))
    if (!item || !item.produto.ativo) throw new ErroDeNegocio(409, "ITEM_INDISPONIVEL", "Um produto selecionado não está mais disponível para essa data.")
    return { item, produtoId: item.produtoId, quantidade: linha.quantidade, precoCentavos: item.precoCentavos ?? item.produto.precoVendaCentavos }
  })
  if (dados.tipoEntrega === "RETIRADA" && !negocio.aceitaRetirada) throw new ErroDeNegocio(422, "RETIRADA_INDISPONIVEL", "Este negócio não está aceitando retirada.")
  if (dados.tipoEntrega === "ENTREGA" && !negocio.aceitaEntrega) throw new ErroDeNegocio(422, "ENTREGA_INDISPONIVEL", "Este negócio não está aceitando entrega.")
  const taxaEntregaCentavos = dados.tipoEntrega === "ENTREGA" ? negocio.taxaEntregaPadraoCentavos : 0
  const subtotal = itens.reduce((soma, item) => soma + item.precoCentavos * item.quantidade, 0)
  if (subtotal < negocio.pedidoMinimoCentavos) throw new ErroDeNegocio(422, "PEDIDO_MINIMO", "O total dos produtos está abaixo do pedido mínimo.")
  if (Date.now() > prazoLimite(data, negocio, { corteEm: menu.corteEm }).getTime()) throw new ErroDeNegocio(409, "CARDAPIO_ENCERRADO", "O prazo para pedir nessa data já terminou.")

  try {
    const pedido = await db.$transaction(async (transacao) => {
      const tx = transacao as unknown as Prisma.TransactionClient
      await travarCapacidade(tx, tenantId, data, itens.map((item) => item.produtoId))
      const dentroDaTransacao = await tx.pedido.findFirst({ where: { chaveIdempotencia }, select: { sinalPercentual: true, sinalCentavos: true, id: true, numero: true, totalCentavos: true, publicToken: true, hashIdempotencia: true } })
      if (dentroDaTransacao) {
        if (dentroDaTransacao.hashIdempotencia !== hashIdempotencia) throw new ErroDeNegocio(409, "CHAVE_IDEMPOTENCIA_REUTILIZADA", "Esta chave já foi usada em outro pedido.")
        return dentroDaTransacao
      }

      const produtos = await tx.produto.findMany({ where: { id: { in: itens.map((item) => item.produtoId) }, ativo: true }, select: { id: true, capacidadeDiaria: true } })
      for (const produto of produtos) {
        const quantidadeSolicitada = itens.filter((item) => item.produtoId === produto.id).reduce((soma, item) => soma + item.quantidade, 0)
        if (produto.capacidadeDiaria !== null) {
          const reservados = await tx.pedidoItem.aggregate({ where: { produtoId: produto.id, pedido: { is: { tenantId, dataEntrega: paraDataDoBanco(data as ISODateString), status: { not: "CANCELADO" } } } }, _sum: { quantidade: true } })
          if ((reservados._sum.quantidade ?? 0) + quantidadeSolicitada > produto.capacidadeDiaria) throw new ErroDeNegocio(409, "CAPACIDADE_ESGOTADA", "A capacidade desse produto para a data acabou.")
        }
      }
      for (const linha of itens) {
        if (linha.item.limiteQuantidade === null) continue
        const reservados = await tx.pedidoItem.aggregate({ where: { produtoId: linha.produtoId, pedido: { is: { tenantId, cardapioId, dataEntrega: paraDataDoBanco(data as ISODateString), status: { not: "CANCELADO" } } } }, _sum: { quantidade: true } })
        if ((reservados._sum.quantidade ?? 0) + linha.quantidade > linha.item.limiteQuantidade) throw new ErroDeNegocio(409, "ITEM_ESGOTADO", "A quantidade disponível desse item acabou.")
      }

      const clienteAtual = await tx.cliente.findUnique({ where: { tenantId_telefone: { tenantId, telefone: dados.telefone } }, select: { id: true, aceitaMarketing: true } })
      const cliente = clienteAtual
        ? await tx.cliente.update({
            where: { id: clienteAtual.id },
            data: {
              nome: dados.nome,
              ativo: true,
              consentimentoLgpdEm: new Date(),
              ...(dados.aceitaMarketing ? { aceitaMarketing: true } : {}),
            },
            select: { id: true },
          })
        : await tx.cliente.create({
            data: {
              tenantId,
              nome: dados.nome,
              telefone: dados.telefone,
              origem: "VITRINE",
              consentimentoLgpdEm: new Date(),
              aceitaMarketing: dados.aceitaMarketing ?? false,
            },
            select: { id: true },
          })
      if (dados.tipoEntrega === "ENTREGA" && dados.enderecoEntrega) {
        const end = dados.enderecoEntrega
        const existentes = await tx.clienteEndereco.findMany({ where: { clienteId: cliente.id }, select: { id: true, logradouro: true, numero: true, bairro: true, cidade: true, uf: true, padrao: true } })
        const igual = existentes.find(
          (e) =>
            e.logradouro.toLowerCase() === end.logradouro.toLowerCase() &&
            (e.numero ?? "") === (end.numero ?? "") &&
            e.bairro.toLowerCase() === end.bairro.toLowerCase() &&
            e.cidade.toLowerCase() === end.cidade.toLowerCase() &&
            e.uf.toUpperCase() === end.uf.toUpperCase(),
        )
        if (!igual) {
          await tx.clienteEndereco.create({
            data: {
              tenantId,
              clienteId: cliente.id,
              logradouro: end.logradouro,
              numero: end.numero ?? null,
              complemento: end.complemento ?? null,
              bairro: end.bairro,
              cidade: end.cidade,
              uf: end.uf,
              cep: end.cep ?? null,
              referencia: end.referencia ?? null,
              padrao: !existentes.some((e) => e.padrao),
            },
          })
        }
      }
      const dadosPedido: DadosCriarPedido = {
        clienteId: cliente.id,
        itens: itens.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })),
        tipoEntrega: dados.tipoEntrega, dataEntrega: data, enderecoEntrega: dados.enderecoEntrega ?? null,
        taxaEntregaCentavos, observacoes: dados.observacoes, confirmarAoCriar: false,
      }
      const criado = await criarPedidoNaTransacao(tx, tenantId, { userId: null, papel: "ATENDENTE" }, dadosPedido, { clienteId: cliente.id, confirmar: false }, {
        sinalPercentual: percentualDeSinal(menu.tipo, menu.sinalPercentual, negocio.sinalPadraoPercentual),
        canal: "VITRINE", cardapioId, precos: Object.fromEntries(itens.map((item) => [item.produtoId, item.precoCentavos])), chaveIdempotencia, hashIdempotencia,
      })
      return { ...criado, clienteId: cliente.id }
    })
    await registrarAuditoria({ tenantId, entidade: "Pedido", entidadeId: pedido.id, acao: "CRIAR", depois: { canal: "VITRINE" } })
    if ("clienteId" in pedido && pedido.clienteId) {
      await registrarAuditoria({
        tenantId,
        entidade: "Cliente",
        entidadeId: pedido.clienteId,
        acao: "CONSENTIMENTO",
        depois: { versaoTermos: VERSAO_TERMOS_LGPD, consentimentoLgpd: true, aceitaMarketing: dados.aceitaMarketing ?? false, origem: "VITRINE" },
      })
    }
    return { pedido, chavePix: negocio.chavePix, repetido: false }
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) throw erro
    if (erro && typeof erro === "object" && "code" in erro && erro.code === "P2002") {
      const concorrente = await pedidoExistentePorChave(tenantId, chaveIdempotencia, hashIdempotencia)
      if (concorrente) return { pedido: concorrente, chavePix: negocio.chavePix, repetido: true }
    }
    throw erro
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

export async function atualizarPedido(tenantId: string, ator: Ator, id: string, dados: DadosAtualizarPedido) {
  const db = prismaDoTenant(tenantId), atual = await db.pedido.findFirst({ where: { id }, include: { itens: true } })
  if (!atual) throw naoEncontrado("Pedido")
  if (!podeEditarItens(atual.status)) throw new ErroDeNegocio(409, "PEDIDO_NAO_EDITAVEL", "O pedido só pode ser editado antes de entrar em produção.")
  const timezone = await db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
  validarData(dados.dataEntrega, timezone.timezone)
  const produtos = await db.produto.findMany({ where: { id: { in: dados.itens.map((i) => i.produtoId) }, ativo: true }, select: { id: true, nome: true, precoVendaCentavos: true, custoTotalCentavos: true } })
  if (produtos.length !== new Set(dados.itens.map((i) => i.produtoId)).size) throw new ErroDeNegocio(422, "PRODUTO_INATIVO", "Um ou mais produtos não existem ou estão inativos.")
  const existentes = new Map(atual.itens.map((i) => [i.produtoId, i]))
  const linhas = dados.itens.map((i) => { const p = produtos.find((x) => x.id === i.produtoId)!; const anterior = existentes.get(i.produtoId); return { ...i, nomeSnapshot: p.nome, precoUnitarioCentavos: anterior?.precoUnitarioCentavos ?? p.precoVendaCentavos, custoUnitarioCentavos: anterior?.custoUnitarioCentavos ?? formatar(p.custoTotalCentavos.toNumber()) } })
  const subtotal = subtotalDoPedido(linhas), desconto = dados.desconto ? descontoEmCentavos(dados.desconto, subtotal) : Math.min(atual.descontoCentavos, subtotal), total = totalDoPedido(subtotal, desconto, dados.taxaEntregaCentavos)
  if (desconto > 0) await validarAprovacao(tenantId, ator.papel, desconto, subtotal)
  await db.$transaction(async (tx) => {
    const contexto = tx as unknown as Prisma.TransactionClient
    await travarCapacidade(contexto, tenantId, daDataDoBanco(atual.dataEntrega), atual.itens.map((item) => item.produtoId))
    await travarCapacidade(contexto, tenantId, dados.dataEntrega, dados.itens.map((item) => item.produtoId))
    await tx.pedido.update({ where: { id }, data: { tipoEntrega: dados.tipoEntrega, dataEntrega: paraDataDoBanco(dados.dataEntrega as ISODateString), janelaInicio: dados.janelaInicio, janelaFim: dados.janelaFim, enderecoEntrega: dados.enderecoEntrega ?? undefined, taxaEntregaCentavos: dados.taxaEntregaCentavos, subtotalCentavos: subtotal, descontoCentavos: desconto, descontoMotivo: dados.desconto ? dados.descontoMotivo : atual.descontoMotivo, totalCentavos: total, custoTotalCentavos: custoDoPedido(linhas), observacoes: dados.observacoes } })
    await tx.pedidoItem.deleteMany({ where: { pedidoId: id } })
    await tx.pedidoItem.createMany({ data: linhas.map((i) => ({ tenantId, pedidoId: id, produtoId: i.produtoId, nomeSnapshot: i.nomeSnapshot, quantidade: i.quantidade, precoUnitarioCentavos: i.precoUnitarioCentavos, custoUnitarioCentavos: i.custoUnitarioCentavos, totalCentavos: i.quantidade * i.precoUnitarioCentavos, observacao: i.observacao })) })
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "EDICAO", descricao: "Pedido editado", userId: ator.userId } })
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "ATUALIZAR" })
  if (desconto !== atual.descontoCentavos) await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "DESCONTO", antes: { descontoCentavos: atual.descontoCentavos }, depois: { descontoCentavos: desconto, motivo: dados.descontoMotivo ?? atual.descontoMotivo } })
}

export async function duplicarPedido(tenantId: string, ator: Ator, id: string, dataEntrega: string) {
  const origem = await prismaDoTenant(tenantId).pedido.findFirst({ where: { id }, include: { itens: true } })
  if (!origem) throw naoEncontrado("Pedido")
  const timezone = await prismaDoTenant(tenantId).tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } }); validarData(dataEntrega, timezone.timezone)
  const ativos = await prismaDoTenant(tenantId).produto.findMany({ where: { id: { in: origem.itens.map((i) => i.produtoId) }, ativo: true }, select: { id: true } })
  const itens = origem.itens.filter((i) => ativos.some((a) => a.id === i.produtoId))
  if (!itens.length) throw new ErroDeNegocio(422, "SEM_PRODUTOS_ATIVOS", "Nenhum produto do pedido original está ativo.")
  return criarPedido(tenantId, ator, { clienteId: origem.clienteId, itens: itens.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade, observacao: i.observacao ?? undefined })), tipoEntrega: origem.tipoEntrega, dataEntrega, janelaInicio: origem.janelaInicio ?? undefined, janelaFim: origem.janelaFim ?? undefined, enderecoEntrega: origem.enderecoEntrega as DadosCriarPedido["enderecoEntrega"], taxaEntregaCentavos: origem.taxaEntregaCentavos, observacoes: origem.observacoes ?? undefined, confirmarAoCriar: false })
}

export async function transicionarStatus(tenantId: string, ator: Ator, id: string, para: StatusPedido) {
  const db = prismaDoTenant(tenantId), pedido = await db.pedido.findFirst({ where: { id }, select: { status: true, tipoEntrega: true } })
  if (!pedido) throw naoEncontrado("Pedido")
  const permitido = podeTransicionar(pedido.status, para, pedido.tipoEntrega, ator.papel)
  if (!permitido.ok) throw new ErroDeNegocio(permitido.code === "SEM_PERMISSAO" ? 403 : 409, permitido.code, permitido.motivo)
  const retrocesso = ehRetrocesso(pedido.status, para)
  await db.$transaction(async (tx) => {
    const mudado = await tx.pedido.updateMany({ where: { id, status: pedido.status }, data: { status: para } })
    if (mudado.count === 0) throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O status mudou em outra sessão. Atualize o pedido.")
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "STATUS", statusAnterior: pedido.status, statusNovo: para, descricao: retrocesso ? "Status revertido" : undefined, userId: ator.userId } })
    if (para === "SAIU_PARA_ENTREGA") await tx.entrega.upsert({ where: { pedidoId: id }, create: { tenantId, pedidoId: id, status: "EM_ROTA", saiuEm: new Date() }, update: { status: "EM_ROTA", saiuEm: new Date(), entregueEm: null } })
    if (para === "ENTREGUE" && pedido.tipoEntrega === "ENTREGA") await tx.entrega.upsert({ where: { pedidoId: id }, create: { tenantId, pedidoId: id, status: "ENTREGUE", saiuEm: new Date(), entregueEm: new Date() }, update: { status: "ENTREGUE", entregueEm: new Date() } })
    // Voltar de "saiu para entrega" desfaz a saída; reabrir um entregue já foi tratado acima (volta a EM_ROTA).
    if (retrocesso && pedido.status === "SAIU_PARA_ENTREGA" && para === "PRONTO") await tx.entrega.updateMany({ where: { pedidoId: id }, data: { status: "AGUARDANDO", saiuEm: null } })
  })
  if (retrocesso && pedido.status === "ENTREGUE") await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "REABRIR", antes: { status: pedido.status }, depois: { status: para } })
}

export async function cancelarPedido(tenantId: string, ator: Ator, id: string, motivo: string) {
  const db = prismaDoTenant(tenantId), pedido = await db.pedido.findFirst({ where: { id }, select: { status: true, dataEntrega: true, itens: { select: { produtoId: true } } } })
  if (!pedido) throw naoEncontrado("Pedido")
  if (!podeCancelar(pedido.status)) throw new ErroDeNegocio(409, "CANCELAMENTO_NAO_PERMITIDO", "Este pedido não pode mais ser cancelado.")
  await db.$transaction(async (tx) => {
    await travarCapacidade(tx as unknown as Prisma.TransactionClient, tenantId, daDataDoBanco(pedido.dataEntrega), pedido.itens.map((item) => item.produtoId))
    const res = await tx.pedido.updateMany({ where: { id, status: pedido.status }, data: { status: "CANCELADO", canceladoMotivo: motivo, canceladoEm: new Date() } })
    if (!res.count) throw new ErroDeNegocio(409, "STATUS_DESATUALIZADO", "O status mudou em outra sessão. Atualize o pedido.")
    await tx.pedidoEvento.create({ data: { tenantId, pedidoId: id, tipo: "STATUS", statusAnterior: pedido.status, statusNovo: "CANCELADO", descricao: motivo, userId: ator.userId } })
  })
  await registrarAuditoria({ tenantId, userId: ator.userId, entidade: "Pedido", entidadeId: id, acao: "CANCELAR", depois: { motivo } })
}
