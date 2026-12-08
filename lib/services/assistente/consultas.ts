import type { ContextoAssistente } from "@/lib/auth/assistente"
import { canalParaOrigem } from "@/lib/auth/assistente"
import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import {
  podeAcessarEntregas,
  podeAcessarEstoque,
  podeAcessarProducao,
  podeVerCusto,
} from "@/lib/domain/permissoes"
import { alertaDeMargem, margemReal } from "@/lib/domain/preco"
import type { CanalAssistente, PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import { LIMITE_PADRAO_LISTA, LIMITE_QUADRO_PEDIDOS } from "@/lib/ui/limites-de-lista"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { listarEntregasDoDia } from "@/lib/services/entregas"
import { obterMargensFinanceiras } from "@/lib/services/financeiro"
import { obterDiaDaAgenda } from "@/lib/services/agenda"
import { obterPainelDeHoje } from "@/lib/services/hoje"
import { podeAcessarAgenda } from "@/lib/domain/permissoes"
import { rotuloDaSituacao } from "@/lib/domain/agenda"
import { listarPedidos, obterPedido } from "@/lib/services/pedidos"
import { obterProducaoDoPeriodo } from "@/lib/services/producao"
import { listarVinculosComResumo } from "@/lib/services/plataforma/assistente-vinculos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  textoDeAlertas,
  textoDeEntregas,
  textoDeEstoque,
  textoDeMargens,
  textoDePedidoDetalhe,
  textoDePedidos,
  textoDeProducao,
  textoDoPainelDeHoje,
  textoDoResumoDiario,
} from "./textos"

async function auditarLeitura(
  ctx: ContextoAssistente,
  ferramenta: string,
  detalhes: Record<string, unknown> = {},
) {
  await registrarAuditoria({
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    entidade: "Assistente",
    entidadeId: ctx.vinculoId,
    acao: "CONSULTAR",
    depois: { ferramenta, origem: canalParaOrigem(ctx.canal), ...detalhes },
  })
}

export async function consultaHoje(ctx: ContextoAssistente, dataInformada?: ISODateString) {
  const data = dataInformada ?? hojeNoFuso(ctx.timezone)
  const dados = await obterPainelDeHoje(ctx.tenantId, ctx.papel, data)
  const agenda = podeAcessarAgenda(ctx.papel) ? await obterDiaDaAgenda(ctx.tenantId, ctx.papel, data) : null
  await auditarLeitura(ctx, "hoje", { data })
  const texto = textoDoPainelDeHoje(dados, ctx.nomeUsuario)
  const situacao = agenda ? ` Agenda: ${rotuloDaSituacao(agenda.situacao, agenda.motivoBloqueio)}, ${agenda.pedidos} pedido${agenda.pedidos === 1 ? "" : "s"} e ${agenda.unidades} unidade${agenda.unidades === 1 ? "" : "s"}.` : ""
  return { dados: { ...dados, agenda }, texto: `${texto}${situacao}` }
}

export async function consultaPedidos(
  ctx: ContextoAssistente,
  filtros: {
    data?: ISODateString
    de?: ISODateString
    ate?: ISODateString
    status?: string
    cliente?: string
  },
) {
  const de = filtros.de ?? filtros.data
  const ate = filtros.ate ?? filtros.data ?? de
  const intervalo = Boolean(de && ate && de !== ate)
  const dados = await listarPedidos(
    ctx.tenantId,
    {
      de,
      ate,
      status: filtros.status,
      busca: filtros.cliente,
      // Período (semana/mês) precisa de página maior que o CRUD padrão.
      limite: intervalo ? LIMITE_QUADRO_PEDIDOS : LIMITE_PADRAO_LISTA,
    },
    ctx.papel,
  )
  await auditarLeitura(ctx, "pedidos", { de, ate, status: filtros.status, cliente: filtros.cliente })
  return { dados, texto: textoDePedidos(dados.itens.length, de, ate) }
}

export async function consultaPedidoDetalhe(ctx: ContextoAssistente, numero: number) {
  const resumo = await prismaDoTenant(ctx.tenantId).pedido.findFirst({
    where: { numero },
    select: { id: true },
  })
  if (!resumo) throw naoEncontrado("Pedido")
  const dados = await obterPedido(ctx.tenantId, resumo.id, ctx.papel)
  if (!dados) throw naoEncontrado("Pedido")
  const mostrarPagamento = ["DONO", "GERENTE", "ATENDENTE"].includes(ctx.papel)
  await auditarLeitura(ctx, "pedido-detalhe", { numero })
  return { dados, texto: textoDePedidoDetalhe(dados, mostrarPagamento) }
}

export async function consultaEntregas(ctx: ContextoAssistente, dataInformada?: ISODateString) {
  if (!podeAcessarEntregas(ctx.papel)) throw semPermissao()
  const data = dataInformada ?? hojeNoFuso(ctx.timezone)
  const dados = await listarEntregasDoDia(ctx.tenantId, ctx.papel, data)
  await auditarLeitura(ctx, "entregas", { data })
  return { dados, texto: textoDeEntregas(dados.itens.length, data) }
}

export async function consultaProducao(
  ctx: ContextoAssistente,
  periodo: { inicio: ISODateString; fim?: ISODateString },
) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  const de = periodo.inicio
  const ate = periodo.fim ?? periodo.inicio
  const dados = await obterProducaoDoPeriodo(ctx.tenantId, ctx.papel, {
    de,
    ate,
    incluirPendentes: false,
  })
  await auditarLeitura(ctx, "producao", { inicio: de, fim: ate })
  return { dados, texto: textoDeProducao(dados.produtos.length, de, ate) }
}

export async function consultaEstoque(
  ctx: ContextoAssistente,
  filtros: { busca?: string; abaixoDoMinimo?: boolean },
) {
  if (!podeAcessarEstoque(ctx.papel)) throw semPermissao()
  const dados = await listarEstoqueDeInsumos(ctx.tenantId, {
    busca: filtros.busca,
    situacao: filtros.abaixoDoMinimo ? "abaixo" : "todos",
    limite: LIMITE_PADRAO_LISTA,
  })
  await auditarLeitura(ctx, "estoque", filtros)
  return { dados, texto: textoDeEstoque(dados.itens.length, Boolean(filtros.abaixoDoMinimo)) }
}

export async function consultaAlertas(ctx: ContextoAssistente) {
  const db = prismaDoTenant(ctx.tenantId)
  const podeCusto = podeVerCusto(ctx.papel)
  const podeEstoque = podeAcessarEstoque(ctx.papel)

  const [inflacao, estoqueBaixo, produtos] = await Promise.all([
    podeCusto
      ? db.alertaInflacaoInsumo.findMany({
          where: { dispensadoEm: null },
          orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
          take: 15,
          select: { id: true, criadoEm: true, dados: true },
        })
      : Promise.resolve([]),
    podeEstoque
      ? listarEstoqueDeInsumos(ctx.tenantId, { situacao: "abaixo", limite: 20 })
      : Promise.resolve({ itens: [] as Awaited<ReturnType<typeof listarEstoqueDeInsumos>>["itens"] }),
    podeCusto
      ? db.produto.findMany({
          where: { ativo: true },
          select: {
            id: true,
            nome: true,
            precoVendaCentavos: true,
            custoTotalCentavos: true,
            margemAlvoPercent: true,
          },
          take: 100,
        })
      : Promise.resolve([]),
  ])

  const config = podeCusto
    ? await db.configFinanceira.findUnique({
        where: { tenantId: ctx.tenantId },
        select: {
          margemPadraoPercent: true,
          taxaPixPercent: true,
          taxaCartaoPercent: true,
          impostoPercent: true,
        },
      })
    : null
  const margemPadrao = config?.margemPadraoPercent.toNumber() ?? 40
  const taxa = Math.max(config?.taxaPixPercent.toNumber() ?? 0, config?.taxaCartaoPercent.toNumber() ?? 0)
  const imposto = config?.impostoPercent.toNumber() ?? 0

  const margensBaixas = produtos
    .map((p) => {
      const preco = p.precoVendaCentavos
      const custo = p.custoTotalCentavos.toNumber()
      const margem = margemReal(preco, custo, taxa, imposto)
      const margemAlvo = p.margemAlvoPercent?.toNumber() ?? margemPadrao
      return {
        id: p.id,
        nome: p.nome,
        margemRealPercent: Math.round(margem * 100) / 100,
        alerta: alertaDeMargem(margem, margemAlvo),
      }
    })
    .filter((p) => p.alerta !== "OK")

  const dados = {
    inflacao: inflacao.map((a) => ({ id: a.id, criadoEm: a.criadoEm.toISOString(), dados: a.dados })),
    estoqueAbaixoDoMinimo: estoqueBaixo.itens,
    margens: margensBaixas,
  }
  await auditarLeitura(ctx, "alertas")
  return {
    dados,
    texto: textoDeAlertas(dados.inflacao.length, dados.estoqueAbaixoDoMinimo.length, dados.margens.length),
  }
}

export async function consultaMargens(
  ctx: ContextoAssistente,
  filtros: { inicio: ISODateString; fim?: ISODateString; produto?: string },
) {
  if (!podeVerCusto(ctx.papel)) throw semPermissao()
  const inicio = filtros.inicio
  const fim = filtros.fim ?? filtros.inicio
  const margens = await obterMargensFinanceiras(ctx.tenantId, { de: inicio, ate: fim })
  const porProduto = filtros.produto
    ? margens.porProduto.filter(
        (p) => p.nome.toLowerCase().includes(filtros.produto!.toLowerCase()) || p.id === filtros.produto,
      )
    : margens.porProduto
  const dados = { ...margens, porProduto }
  await auditarLeitura(ctx, "margens", { inicio, fim, produto: filtros.produto })
  return { dados, texto: textoDeMargens(porProduto.length, inicio, fim) }
}

export async function consultaResumosDiarios(canal: CanalAssistente, ator?: { segredoOk: true }) {
  void ator
  const vinculos = await listarVinculosComResumo(canal)
  const itens: { chatId: string; texto: string }[] = []

  for (const vinculo of vinculos) {
    const membership = await prismaDoTenant(vinculo.tenantId).membership.findFirst({
      where: { userId: vinculo.userId, ativo: true },
      select: { papel: true, user: { select: { nome: true, ativo: true } } },
    })
    if (!membership?.user.ativo) continue
    const data = hojeNoFuso(vinculo.tenant.timezone)
    const painel = await obterPainelDeHoje(vinculo.tenantId, membership.papel as PapelMembro, data)
    const alertas =
      (painel.alertasInflacao?.length ?? 0) +
      (painel.exigemAcao.length > 0 ? 1 : 0)
    itens.push({
      chatId: vinculo.chatId,
      texto: textoDoResumoDiario({
        nomeUsuario: membership.user.nome,
        nomeNegocio: vinculo.tenant.nome,
        data,
        pedidos: painel.totalDePedidos,
        faturamentoCentavos: painel.financeiro
          ? painel.financeiro.recebidoCentavos + painel.financeiro.aReceberCentavos
          : undefined,
        entregas: painel.entregas.length,
        alertas,
      }),
    })
    await registrarAuditoria({
      tenantId: vinculo.tenantId,
      userId: vinculo.userId,
      entidade: "Assistente",
      entidadeId: vinculo.id,
      acao: "CONSULTAR",
      depois: { ferramenta: "resumos-diarios", origem: canalParaOrigem(canal), chatId: vinculo.chatId },
    })
  }

  return { itens }
}

export function respostaOk<T>(dados: T, texto?: string) {
  return texto !== undefined ? { ok: true as const, dados, texto } : { ok: true as const, dados }
}

export function garantirPapel(papel: PapelMembro, permitido: readonly PapelMembro[]) {
  if (!permitido.includes(papel)) throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Seu perfil não tem permissão para isso.")
}
