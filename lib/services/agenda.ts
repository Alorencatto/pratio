import {
  conferirPedido,
  intervalosSeSobrepoem,
  motivoParaNaoGerar,
  situacaoDoDia,
  type AvisoDaAgenda,
  type BloqueioDaAgenda,
  type ConfigAgenda,
  type OcupacaoDoDia,
} from "@/lib/domain/agenda"
import { datasDoPeriodo } from "@/lib/domain/cardapio"
import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { ultimoDiaDoMes } from "@/lib/domain/fechamento"
import { podeVerValoresDaAgenda } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import type { DadosBloqueioAgenda, DadosConferirAgenda, DadosFuncionamento } from "@/lib/schemas/agenda"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

const SELECT_CONFIG = {
  timezone: true,
  horarioCorte: true,
  antecedenciaMinimaHoras: true,
  diasFuncionamento: true,
  capacidadePedidosDia: true,
  capacidadeUnidadesDia: true,
} as const

type PedidoDoDia = {
  id: string
  numero: number
  status: string
  totalCentavos: number
  cliente: { nome: string }
  itens: { produtoId: string; quantidade: number; nomeSnapshot: string; produto: { capacidadeDiaria: number | null; categoriaId: string | null } }[]
}

function configDe(tenant: ConfigAgenda): ConfigAgenda {
  return {
    timezone: tenant.timezone,
    horarioCorte: tenant.horarioCorte,
    antecedenciaMinimaHoras: tenant.antecedenciaMinimaHoras,
    diasFuncionamento: tenant.diasFuncionamento?.length ? tenant.diasFuncionamento : [0, 1, 2, 3, 4, 5, 6],
    capacidadePedidosDia: tenant.capacidadePedidosDia,
    capacidadeUnidadesDia: tenant.capacidadeUnidadesDia,
  }
}

async function carregarContexto(tenantId: string, db: TransacaoDoTenant = prismaDoTenant(tenantId)) {
  const [tenant, bloqueios] = await Promise.all([
    db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: SELECT_CONFIG }),
    db.bloqueioAgenda.findMany({ orderBy: { inicio: "asc" } }),
  ])
  return {
    config: configDe(tenant),
    bloqueios: bloqueios.map((bloqueio) => ({
      id: bloqueio.id,
      inicio: daDataDoBanco(bloqueio.inicio),
      fim: daDataDoBanco(bloqueio.fim),
      motivo: bloqueio.motivo,
    })),
  }
}

async function pedidosDoIntervalo(tenantId: string, de: ISODateString, ate: ISODateString, excluirPedidoId?: string, db: TransacaoDoTenant = prismaDoTenant(tenantId)) {
  return db.pedido.findMany({
    where: {
      dataEntrega: { gte: paraDataDoBanco(de), lte: paraDataDoBanco(ate) },
      status: { not: "CANCELADO" },
      ...(excluirPedidoId ? { id: { not: excluirPedidoId } } : {}),
    },
    select: {
      id: true,
      numero: true,
      status: true,
      totalCentavos: true,
      dataEntrega: true,
      cliente: { select: { nome: true } },
      itens: { select: { produtoId: true, quantidade: true, nomeSnapshot: true, produto: { select: { capacidadeDiaria: true, categoriaId: true } } } },
    },
    orderBy: { numero: "asc" },
  })
}

function ocupacaoDosPedidos(pedidos: PedidoDoDia[], filtro?: { categoriaId?: string; produtoId?: string }): OcupacaoDoDia & { faturamentoCentavos: number } {
  const considerados = pedidos.filter((pedido) => {
    if (!filtro?.categoriaId && !filtro?.produtoId) return true
    return pedido.itens.some((item) => {
      if (filtro.produtoId && item.produtoId !== filtro.produtoId) return false
      if (filtro.categoriaId && item.produto.categoriaId !== filtro.categoriaId) return false
      return true
    })
  })
  const produtos = new Map<string, OcupacaoDoDia["produtos"][number]>()
  let unidades = 0
  let faturamentoCentavos = 0
  for (const pedido of considerados) {
    faturamentoCentavos += pedido.totalCentavos
    for (const item of pedido.itens) {
      if (filtro?.produtoId && item.produtoId !== filtro.produtoId) continue
      if (filtro?.categoriaId && item.produto.categoriaId !== filtro.categoriaId) continue
      unidades += item.quantidade
      const atual = produtos.get(item.produtoId)
      produtos.set(item.produtoId, {
        produtoId: item.produtoId,
        nome: item.nomeSnapshot,
        quantidade: (atual?.quantidade ?? 0) + item.quantidade,
        capacidadeDiaria: item.produto.capacidadeDiaria,
      })
    }
  }
  return { pedidos: considerados.length, unidades, produtos: [...produtos.values()], faturamentoCentavos }
}

export async function obterAgendaDoMes(
  tenantId: string,
  papel: PapelMembro,
  filtros: { mes: string; categoriaId?: string; produtoId?: string },
) {
  const de = `${filtros.mes}-01` as ISODateString
  const ate = ultimoDiaDoMes(de)
  const { config, bloqueios } = await carregarContexto(tenantId)
  const pedidos = await pedidosDoIntervalo(tenantId, de, ate)
  const porDia = new Map<string, typeof pedidos>()
  for (const pedido of pedidos) {
    const data = daDataDoBanco(pedido.dataEntrega)
    const lista = porDia.get(data) ?? []
    lista.push(pedido)
    porDia.set(data, lista)
  }
  const verValores = podeVerValoresDaAgenda(papel)
  const dias = datasDoPeriodo(de, ate).map((data) => {
    const doDia = porDia.get(data) ?? []
    const ocupacao = ocupacaoDosPedidos(doDia)
    const filtrada = ocupacaoDosPedidos(doDia, filtros)
    const situacao = situacaoDoDia(data, ocupacao, config, bloqueios)
    return {
      data,
      pedidos: filtrada.pedidos,
      unidades: filtrada.unidades,
      faturamentoCentavos: verValores ? filtrada.faturamentoCentavos : null,
      situacao: situacao.situacao,
      motivoBloqueio: situacao.motivoBloqueio,
    }
  })
  return { mes: filtros.mes, dias, funcionamento: config }
}

export async function obterDiaDaAgenda(tenantId: string, papel: PapelMembro, data: ISODateString) {
  const { config, bloqueios } = await carregarContexto(tenantId)
  const pedidos = await pedidosDoIntervalo(tenantId, data, data)
  const ocupacao = ocupacaoDosPedidos(pedidos)
  const situacao = situacaoDoDia(data, ocupacao, config, bloqueios)
  const verValores = podeVerValoresDaAgenda(papel)
  return {
    data,
    ...situacao,
    faturamentoCentavos: verValores ? ocupacao.faturamentoCentavos : null,
    encomendas: pedidos.map((pedido) => ({
      id: pedido.id,
      numero: pedido.numero,
      status: pedido.status,
      cliente: papel === "COZINHA" ? "Cliente" : pedido.cliente.nome,
      unidades: pedido.itens.reduce((soma, item) => soma + item.quantidade, 0),
      totalCentavos: verValores ? pedido.totalCentavos : null,
    })),
  }
}

export async function conferirAgendaDoPedido(tenantId: string, dados: DadosConferirAgenda, agora = new Date(), db: TransacaoDoTenant = prismaDoTenant(tenantId)): Promise<AvisoDaAgenda[]> {
  const { config, bloqueios } = await carregarContexto(tenantId, db)
  const pedidos = await pedidosDoIntervalo(tenantId, dados.data as ISODateString, dados.data as ISODateString, dados.pedidoId, db)
  const ocupacao = ocupacaoDosPedidos(pedidos)
  const ids = [...new Set(dados.itens.map((item) => item.produtoId))]
  const produtos = ids.length
    ? await db.produto.findMany({
        where: { id: { in: ids } },
        select: { id: true, nome: true, capacidadeDiaria: true },
      })
    : []
  const porId = new Map(produtos.map((produto) => [produto.id, produto]))
  return conferirPedido({
    data: dados.data as ISODateString,
    ocupacao,
    itens: dados.itens.map((item) => ({
      produtoId: item.produtoId,
      nome: porId.get(item.produtoId)?.nome ?? "Produto",
      quantidade: item.quantidade,
      capacidadeDiaria: porId.get(item.produtoId)?.capacidadeDiaria ?? null,
    })),
    config,
    bloqueios,
    agora,
  })
}

export async function exigirAvisosAceitos(tenantId: string, dados: DadosConferirAgenda, aceitarAvisos: boolean | undefined) {
  const avisos = await conferirAgendaDoPedido(tenantId, dados)
  if (avisos.length && !aceitarAvisos) {
    const { ErroDeNegocio } = await import("@/lib/http/erros")
    throw new ErroDeNegocio(422, "AVISOS_DA_AGENDA", "Confirme os avisos da agenda para salvar o pedido.", { details: avisos })
  }
  return avisos
}

export async function obterFuncionamento(tenantId: string) {
  const { config, bloqueios } = await carregarContexto(tenantId)
  return {
    diasFuncionamento: config.diasFuncionamento,
    capacidadePedidosDia: config.capacidadePedidosDia,
    capacidadeUnidadesDia: config.capacidadeUnidadesDia,
    bloqueios,
  }
}

export async function salvarFuncionamento(tenantId: string, userId: string, dados: DadosFuncionamento) {
  const dias = [...dados.diasFuncionamento].sort((a, b) => a - b)
  await prismaDoTenant(tenantId).tenant.update({
    where: { id: tenantId },
    data: {
      diasFuncionamento: dias,
      capacidadePedidosDia: dados.capacidadePedidosDia,
      capacidadeUnidadesDia: dados.capacidadeUnidadesDia,
    },
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "Tenant",
    entidadeId: tenantId,
    acao: "FUNCIONAMENTO",
    depois: { diasFuncionamento: dias, capacidadePedidosDia: dados.capacidadePedidosDia, capacidadeUnidadesDia: dados.capacidadeUnidadesDia },
  })
  return obterFuncionamento(tenantId)
}

export async function criarBloqueio(tenantId: string, userId: string, dados: DadosBloqueioAgenda) {
  const existentes = await prismaDoTenant(tenantId).bloqueioAgenda.findMany()
  const sobreposto = existentes.find((bloqueio) =>
    intervalosSeSobrepoem(dados.inicio, dados.fim, daDataDoBanco(bloqueio.inicio), daDataDoBanco(bloqueio.fim)),
  )
  if (sobreposto) throw conflito("BLOQUEIO_SOBREPOSTO", "Este intervalo se sobrepõe a um bloqueio já cadastrado.")
  const criado = await prismaDoTenant(tenantId).bloqueioAgenda.create({
    data: {
      tenantId,
      inicio: paraDataDoBanco(dados.inicio as ISODateString),
      fim: paraDataDoBanco(dados.fim as ISODateString),
      motivo: dados.motivo,
      criadoPorId: userId,
    },
  })
  await registrarAuditoria({ tenantId, userId, entidade: "BloqueioAgenda", entidadeId: criado.id, acao: "CRIAR", depois: dados })
  return { id: criado.id, inicio: dados.inicio, fim: dados.fim, motivo: dados.motivo }
}

export async function excluirBloqueio(tenantId: string, userId: string, id: string) {
  const atual = await prismaDoTenant(tenantId).bloqueioAgenda.findFirst({ where: { id } })
  if (!atual) throw naoEncontrado("Bloqueio")
  await prismaDoTenant(tenantId).bloqueioAgenda.delete({ where: { id } })
  await registrarAuditoria({ tenantId, userId, entidade: "BloqueioAgenda", entidadeId: id, acao: "EXCLUIR", antes: { inicio: daDataDoBanco(atual.inicio), fim: daDataDoBanco(atual.fim), motivo: atual.motivo } })
}

export async function motivoAgendaDaRecorrencia(tenantId: string, data: ISODateString, unidadesDoPedido: number) {
  const { config, bloqueios } = await carregarContexto(tenantId)
  const pedidos = await pedidosDoIntervalo(tenantId, data, data)
  return motivoParaNaoGerar(data, ocupacaoDosPedidos(pedidos), unidadesDoPedido, config, bloqueios)
}

export type BloqueioListado = BloqueioDaAgenda & { id: string }
