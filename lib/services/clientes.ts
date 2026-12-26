import { clienteFoiAnonimizado, PREFIXO_CLIENTE_ANONIMIZADO } from "@/lib/domain/privacidade-do-cliente"
import { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { daDataDoBanco } from "@/lib/domain/datas"
import { resumoHistoricoPedidos } from "@/lib/domain/cliente"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type {
  DadosAtualizarCliente,
  DadosCliente,
  FiltrosClientes,
  FiltrosPedidosCliente,
} from "@/lib/schemas/cliente"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  normalizarListaEnderecos,
  SELECT_ENDERECO,
  sincronizarEnderecosDoCliente,
  validarPropriedadeEnderecos,
} from "./clientes-enderecos"

export const VERSAO_TERMOS_LGPD = "2026-12-v1"

type Ator = { userId: string | null; papel?: PapelMembro }

const SELECT_CLIENTE_DETALHE = {
  id: true,
  nome: true,
  telefone: true,
  email: true,
  documento: true,
  observacoes: true,
  origem: true,
  tags: true,
  consentimentoLgpdEm: true,
  aceitaMarketing: true,
  ativo: true,
  createdAt: true,
  updatedAt: true,
  enderecos: {
    select: SELECT_ENDERECO,
    orderBy: [{ padrao: "desc" }, { id: "asc" }],
  },
} satisfies Prisma.ClienteSelect

export async function listarClientes(tenantId: string, filtros: FiltrosClientes) {
  const buscaDigitos = filtros.busca?.replace(/\D/g, "")
  const filtroAtivo =
    filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "false" ? false : true }

  const linhas = await prismaDoTenant(tenantId).cliente.findMany({
    where: {
      ...filtroAtivo,
      ...(filtros.origem ? { origem: filtros.origem } : {}),
      ...(filtros.busca
        ? {
            OR: [
              { nome: { contains: filtros.busca, mode: "insensitive" } },
              ...(buscaDigitos ? [{ telefone: { contains: buscaDigitos } }] : []),
            ],
          }
        : {}),
    },
    select: {
      id: true,
      nome: true,
      telefone: true,
      email: true,
      origem: true,
      tags: true,
      ativo: true,
      aceitaMarketing: true,
      consentimentoLgpdEm: true,
      enderecos: { where: { padrao: true }, take: 1, select: SELECT_ENDERECO },
      _count: { select: { pedidos: { where: { status: { not: "CANCELADO" } } } } },
    },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
  })

  const itens = linhas.slice(0, filtros.limite).map((c) => ({
    id: c.id,
    nome: c.nome,
    telefone: c.telefone,
    email: c.email,
    origem: c.origem,
    tags: c.tags,
    ativo: c.ativo,
    aceitaMarketing: c.aceitaMarketing,
    consentimentoLgpdEm: c.consentimentoLgpdEm,
    enderecoPadrao: c.enderecos[0] ?? null,
    totalPedidos: c._count.pedidos,
  }))

  return { itens, proximoCursor: linhas.length > filtros.limite ? itens.at(-1)?.id ?? null : null }
}

export async function obterCliente(
  tenantId: string,
  id: string,
  opcoes: { exigirAtivo?: boolean } = {},
) {
  const db = prismaDoTenant(tenantId)
  const cliente = await db.cliente.findFirst({
    where: { id, ...(opcoes.exigirAtivo ? { ativo: true } : {}) },
    select: SELECT_CLIENTE_DETALHE,
  })
  if (!cliente) return null

  const pedidosResumo = await db.pedido.findMany({
    where: { clienteId: cliente.id },
    select: { status: true, totalCentavos: true, dataEntrega: true },
  })
  const resumoPedidos = resumoHistoricoPedidos(
    pedidosResumo.map((p) => ({
      status: p.status,
      totalCentavos: p.totalCentavos,
      dataEntrega: daDataDoBanco(p.dataEntrega),
    })),
  )
  return { ...cliente, resumoPedidos }
}

export type EntradaCriarCliente = Pick<DadosCliente, "nome" | "telefone"> &
  Partial<Omit<DadosCliente, "nome" | "telefone">>

export async function criarCliente(tenantId: string, dados: EntradaCriarCliente, ator?: Ator) {
  const enderecos = normalizarListaEnderecos(dados.enderecos)
  const consentimentoLgpdEm = dados.consentimentoLgpd ? new Date() : null

  try {
    const criado = await prismaDoTenant(tenantId).$transaction(async (tx) => {
      const cliente = await tx.cliente.create({
        data: {
          tenantId,
          nome: dados.nome,
          telefone: dados.telefone,
          email: dados.email ?? null,
          documento: dados.documento ?? null,
          observacoes: dados.observacoes ?? null,
          origem: dados.origem ?? "MANUAL",
          tags: dados.tags ?? [],
          consentimentoLgpdEm,
          aceitaMarketing: dados.aceitaMarketing ?? false,
        },
        select: { id: true },
      })
      if (enderecos.length > 0) {
        await tx.clienteEndereco.createMany({
          data: enderecos.map((e) => ({
            tenantId,
            clienteId: cliente.id,
            apelido: e.apelido ?? null,
            cep: e.cep ?? null,
            logradouro: e.logradouro,
            numero: e.numero ?? null,
            complemento: e.complemento ?? null,
            bairro: e.bairro,
            cidade: e.cidade,
            uf: e.uf,
            referencia: e.referencia ?? null,
            padrao: e.padrao,
          })),
        })
      }
      return tx.cliente.findFirstOrThrow({ where: { id: cliente.id }, select: SELECT_CLIENTE_DETALHE })
    })

    if (consentimentoLgpdEm || criado.aceitaMarketing) {
      await registrarAuditoria({
        tenantId,
        userId: ator?.userId ?? null,
        entidade: "Cliente",
        entidadeId: criado.id,
        acao: "CONSENTIMENTO",
        depois: {
          versaoTermos: consentimentoLgpdEm ? VERSAO_TERMOS_LGPD : null,
          consentimentoLgpd: Boolean(consentimentoLgpdEm),
          aceitaMarketing: criado.aceitaMarketing,
          origem: criado.origem,
        },
      })
    }
    return criado
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      const existente = await prismaDoTenant(tenantId).cliente.findUnique({
        where: { tenantId_telefone: { tenantId, telefone: dados.telefone } },
        select: { id: true },
      })
      throw new ErroDeNegocio(409, "TELEFONE_EM_USO", "Este telefone já está cadastrado. Selecione o cliente existente.", {
        details: existente ? [{ clienteId: existente.id }] : [],
      })
    }
    throw erro
  }
}

export async function atualizarCliente(tenantId: string, id: string, dados: DadosAtualizarCliente, ator?: Ator) {
  const db = prismaDoTenant(tenantId)
  const atual = await db.cliente.findFirst({
    where: { id },
    select: { id: true, telefone: true, ativo: true, consentimentoLgpdEm: true, aceitaMarketing: true, enderecos: { select: { id: true } } },
  })
  if (!atual) throw naoEncontrado("Cliente")
  if (clienteFoiAnonimizado(atual.telefone)) throw naoEncontrado("Cliente editável")

  const idsExistentes = new Set(atual.enderecos.map((e) => e.id))
  const enderecosNormalizados = dados.enderecos !== undefined ? normalizarListaEnderecos(dados.enderecos) : undefined
  if (enderecosNormalizados) validarPropriedadeEnderecos(enderecosNormalizados, idsExistentes)

  const novoConsentimento =
    dados.consentimentoLgpd === true
      ? atual.consentimentoLgpdEm ?? new Date()
      : dados.consentimentoLgpd === false
        ? null
        : atual.consentimentoLgpdEm
  const novoMarketing = dados.aceitaMarketing ?? atual.aceitaMarketing

  try {
    const atualizado = await db.$transaction(async (tx) => {
      const alterados = await tx.cliente.updateMany({
        where: { id, NOT: { telefone: { startsWith: PREFIXO_CLIENTE_ANONIMIZADO } } },
        data: {
          nome: dados.nome,
          telefone: dados.telefone,
          email: dados.email ?? null,
          documento: dados.documento ?? null,
          observacoes: dados.observacoes ?? null,
          ...(dados.origem !== undefined ? { origem: dados.origem } : {}),
          ...(dados.tags !== undefined ? { tags: dados.tags } : {}),
          ...(dados.ativo !== undefined ? { ativo: dados.ativo } : {}),
          consentimentoLgpdEm: novoConsentimento,
          aceitaMarketing: novoMarketing,
        },
      })
      if (!alterados.count) throw naoEncontrado("Cliente editável")
      if (enderecosNormalizados !== undefined) {
        await sincronizarEnderecosDoCliente(tx as unknown as Prisma.TransactionClient, tenantId, id, idsExistentes, enderecosNormalizados)
      }
      return tx.cliente.findFirstOrThrow({ where: { id }, select: SELECT_CLIENTE_DETALHE })
    })

    if (Boolean(atual.consentimentoLgpdEm) !== Boolean(novoConsentimento) || atual.aceitaMarketing !== novoMarketing) {
      await registrarAuditoria({
        tenantId,
        userId: ator?.userId ?? null,
        entidade: "Cliente",
        entidadeId: id,
        acao: "CONSENTIMENTO",
        antes: { consentimentoLgpd: Boolean(atual.consentimentoLgpdEm), aceitaMarketing: atual.aceitaMarketing },
        depois: { versaoTermos: novoConsentimento ? VERSAO_TERMOS_LGPD : null, consentimentoLgpd: Boolean(novoConsentimento), aceitaMarketing: novoMarketing },
      })
    }
    if (dados.ativo !== undefined && dados.ativo !== atual.ativo) {
      await registrarAuditoria({ tenantId, userId: ator?.userId ?? null, entidade: "Cliente", entidadeId: id, acao: "ATUALIZAR", antes: { ativo: atual.ativo }, depois: { ativo: dados.ativo } })
    }
    return atualizado
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      const existente = await db.cliente.findUnique({ where: { tenantId_telefone: { tenantId, telefone: dados.telefone } }, select: { id: true } })
      throw new ErroDeNegocio(409, "TELEFONE_EM_USO", "Este telefone já está cadastrado em outro cliente.", { details: existente ? [{ clienteId: existente.id }] : [] })
    }
    throw erro
  }
}

export async function listarPedidosDoCliente(tenantId: string, clienteId: string, filtros: FiltrosPedidosCliente) {
  const db = prismaDoTenant(tenantId)
  if (!(await db.cliente.findFirst({ where: { id: clienteId }, select: { id: true } }))) throw naoEncontrado("Cliente")

  const [linhas, todosParaResumo] = await Promise.all([
    db.pedido.findMany({
      where: { clienteId },
      select: {
        id: true,
        numero: true,
        status: true,
        statusPagamento: true,
        canal: true,
        tipoEntrega: true,
        dataEntrega: true,
        totalCentavos: true,
        createdAt: true,
        _count: { select: { itens: true } },
        eventos: { where: { tipo: "STATUS", statusAnterior: null, descricao: { contains: "via MCP" } }, select: { id: true }, take: 1 },
      },
      orderBy: [{ dataEntrega: "desc" }, { numero: "desc" }, { id: "desc" }],
      take: filtros.limite + 1,
      ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    }),
    db.pedido.findMany({ where: { clienteId }, select: { status: true, totalCentavos: true, dataEntrega: true } }),
  ])

  const itens = linhas.slice(0, filtros.limite).map((p) => ({
    id: p.id, numero: p.numero, status: p.status, statusPagamento: p.statusPagamento, canal: p.canal, tipoEntrega: p.tipoEntrega, dataEntrega: daDataDoBanco(p.dataEntrega), totalCentavos: p.totalCentavos, totalItens: p._count.itens, criadoViaMcp: p.eventos.length > 0, createdAt: p.createdAt,
  }))
  const resumo = resumoHistoricoPedidos(todosParaResumo.map((p) => ({ status: p.status, totalCentavos: p.totalCentavos, dataEntrega: daDataDoBanco(p.dataEntrega) })))
  return { itens, proximoCursor: linhas.length > filtros.limite ? itens.at(-1)?.id ?? null : null, resumo }
}

export async function exigirClienteDoTenant(tenantId: string, id: string) {
  const cliente = await obterCliente(tenantId, id, { exigirAtivo: true })
  if (!cliente) throw naoEncontrado("Cliente")
  return cliente
}
