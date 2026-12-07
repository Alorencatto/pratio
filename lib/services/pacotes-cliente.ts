import {
  alertaSaldoBaixo,
  alertaVencimentoEm,
  calcularVencimento,
  ELEGIVEL_TODOS,
  saldoUnidades,
  statusDerivadoDoPacote,
  valorUnitarioBaseCentavos,
} from "@/lib/domain/pacote"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { naoEncontrado } from "@/lib/http/erros"
import type { DadosVenderPacote } from "@/lib/schemas/pacote"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { exigirOperacaoDePacote } from "@/lib/services/pacotes-modelos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export function projetarPacoteCliente(
  p: {
    id: string
    clienteId: string
    modeloPacoteId: string | null
    nomeSnapshot: string
    quantidadeUnidades: number
    precoCentavos: number
    produtoIdsElegiveis: string[]
    categoriaIdsElegiveis: string[]
    compradoEm: Date
    venceEm: Date | null
    status: "ATIVO" | "ESGOTADO" | "VENCIDO" | "CANCELADO"
    createdAt: Date
    consumos: { unidades: number; estornadoEm: Date | null }[]
  },
  hoje: ISODateString,
) {
  const consumosAtivos = p.consumos.filter((c) => !c.estornadoEm)
  const saldo = saldoUnidades(p.quantidadeUnidades, consumosAtivos)
  const status = statusDerivadoDoPacote({
    statusGravado: p.status,
    saldo,
    venceEm: p.venceEm ? daDataDoBanco(p.venceEm) : null,
    hoje,
  })
  return {
    id: p.id,
    clienteId: p.clienteId,
    modeloPacoteId: p.modeloPacoteId,
    nome: p.nomeSnapshot,
    quantidadeUnidades: p.quantidadeUnidades,
    precoCentavos: p.precoCentavos,
    valorUnitarioCentavos: valorUnitarioBaseCentavos(p.precoCentavos, p.quantidadeUnidades),
    produtoIdsElegiveis: p.produtoIdsElegiveis,
    categoriaIdsElegiveis: p.categoriaIdsElegiveis,
    compradoEm: daDataDoBanco(p.compradoEm),
    venceEm: p.venceEm ? daDataDoBanco(p.venceEm) : null,
    status,
    saldoUnidades: saldo,
    alertaVencimento: alertaVencimentoEm(p.venceEm ? daDataDoBanco(p.venceEm) : null, hoje),
    alertaSaldoBaixo: alertaSaldoBaixo(saldo),
    createdAt: p.createdAt.toISOString(),
  }
}

export async function listarPacotesDoCliente(
  tenantId: string,
  clienteId: string,
  timezone: string,
  filtros: { status: string; cursor?: string; limite: number },
) {
  const db = prismaDoTenant(tenantId)
  const cliente = await db.cliente.findFirst({ where: { id: clienteId }, select: { id: true } })
  if (!cliente) throw naoEncontrado("Cliente")
  const hoje = hojeNoFuso(timezone)
  const where: Prisma.PacoteClienteWhereInput = {
    clienteId,
    ...(filtros.status === "todos" ? {} : { status: filtros.status as "ATIVO" }),
  }
  const linhas = await db.pacoteCliente.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    include: { consumos: { select: { unidades: true, estornadoEm: true } } },
  })
  const pagina = linhas.slice(0, filtros.limite)
  const itens = pagina.map((p) => projetarPacoteCliente(p, hoje))
  await Promise.all(
    itens
      .filter((item, i) => item.status !== pagina[i]!.status)
      .map((item) => db.pacoteCliente.update({ where: { id: item.id }, data: { status: item.status } })),
  )
  return {
    itens,
    proximoCursor: linhas.length > filtros.limite ? pagina.at(-1)!.id : null,
  }
}

export async function extratoDoPacote(tenantId: string, pacoteId: string, timezone: string) {
  const db = prismaDoTenant(tenantId)
  const pacote = await db.pacoteCliente.findFirst({
    where: { id: pacoteId },
    include: {
      consumos: {
        orderBy: { createdAt: "asc" },
        include: { pedido: { select: { id: true, numero: true } } },
      },
      pagamentos: { orderBy: { createdAt: "asc" } },
    },
  })
  if (!pacote) throw naoEncontrado("Pacote")
  const hoje = hojeNoFuso(timezone)
  const projetado = projetarPacoteCliente(pacote, hoje)
  return {
    pacote: projetado,
    pagamentos: pacote.pagamentos.map((p) => ({
      id: p.id,
      metodo: p.metodo,
      valorCentavos: p.valorCentavos,
      status: p.status,
      pagoEm: p.pagoEm.toISOString(),
      estornadoEm: p.estornadoEm?.toISOString() ?? null,
    })),
    consumos: pacote.consumos.map((c) => ({
      id: c.id,
      unidades: c.unidades,
      valorApropriadoCentavos: c.valorApropriadoCentavos,
      pedidoId: c.pedidoId,
      pedidoNumero: c.pedido.numero,
      estornadoEm: c.estornadoEm?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
  }
}

export async function venderPacote(
  tenantId: string,
  ator: { userId: string; papel: PapelMembro },
  clienteId: string,
  dados: DadosVenderPacote,
  timezone: string,
) {
  exigirOperacaoDePacote(ator.papel)
  const db = prismaDoTenant(tenantId)
  const [cliente, modelo] = await Promise.all([
    db.cliente.findFirst({ where: { id: clienteId, ativo: true }, select: { id: true } }),
    db.modeloPacote.findFirst({
      where: { id: dados.modeloPacoteId, ativo: true },
      include: { produtos: true, categorias: true },
    }),
  ])
  if (!cliente) throw naoEncontrado("Cliente")
  if (!modelo) throw naoEncontrado("Modelo de pacote")
  const hoje = hojeNoFuso(timezone)
  const venceEm = calcularVencimento(hoje, modelo.validadeDias)
  const pacote = await db.$transaction(async (tx) => {
    const criado = await tx.pacoteCliente.create({
      data: {
        tenantId,
        clienteId,
        modeloPacoteId: modelo.id,
        nomeSnapshot: modelo.nome,
        quantidadeUnidades: modelo.quantidadeUnidades,
        precoCentavos: modelo.precoCentavos,
        produtoIdsElegiveis: modelo.todosProdutos ? [ELEGIVEL_TODOS] : modelo.produtos.map((p) => p.produtoId),
        categoriaIdsElegiveis: modelo.todasCategorias ? [ELEGIVEL_TODOS] : modelo.categorias.map((c) => c.categoriaId),
        compradoEm: paraDataDoBanco(hoje),
        venceEm: venceEm ? paraDataDoBanco(venceEm) : null,
        status: "ATIVO",
      },
    })
    await tx.pagamentoPacote.create({
      data: {
        tenantId,
        pacoteClienteId: criado.id,
        metodo: dados.metodo,
        valorCentavos: modelo.precoCentavos,
        status: "CONFIRMADO",
        pagoEm: dados.pagoEm ? new Date(dados.pagoEm) : new Date(),
        registradoPorId: ator.userId,
      },
    })
    return tx.pacoteCliente.findFirstOrThrow({
      where: { id: criado.id },
      include: { consumos: { select: { unidades: true, estornadoEm: true } }, pagamentos: true },
    })
  })
  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "PacoteCliente",
    entidadeId: pacote.id,
    acao: "VENDER",
    depois: {
      clienteId,
      modeloPacoteId: modelo.id,
      precoCentavos: modelo.precoCentavos,
      quantidadeUnidades: modelo.quantidadeUnidades,
    },
  })
  return projetarPacoteCliente(pacote, hoje)
}

export async function listarAlertasDePacotes(tenantId: string, timezone: string) {
  const db = prismaDoTenant(tenantId)
  const hoje = hojeNoFuso(timezone)
  const pacotes = await db.pacoteCliente.findMany({
    where: { status: { in: ["ATIVO", "ESGOTADO"] } },
    include: {
      consumos: { select: { unidades: true, estornadoEm: true } },
      cliente: { select: { id: true, nome: true, telefone: true } },
    },
    take: 200,
  })
  return pacotes
    .map((p) => {
      const item = projetarPacoteCliente(p, hoje)
      return { ...item, cliente: p.cliente }
    })
    .filter((p) => p.status === "ATIVO" && (p.alertaVencimento || p.alertaSaldoBaixo))
}

export async function pacotesAtivosParaPedido(tenantId: string, clienteId: string, timezone: string) {
  const { itens } = await listarPacotesDoCliente(tenantId, clienteId, timezone, {
    status: "ATIVO",
    limite: 50,
  })
  return itens.filter((p) => p.saldoUnidades > 0 && p.status === "ATIVO")
}
