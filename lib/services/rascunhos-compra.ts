import { env } from "@/lib/config/env"
import {
  corresponderInsumoDaNota,
  normalizarTextoDeCorrespondencia,
} from "@/lib/domain/correspondencia-de-insumo"
import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { sugerirFornecedorDaNota } from "@/lib/domain/nota-de-compra"
import {
  separarItensDoRascunho,
  statusAposRegistro,
  type ItemRascunhoCompra,
  type ResumoRascunhoCompra,
} from "@/lib/domain/rascunho-compra"
import type { Prisma } from "@/lib/generated/prisma/client"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { ItemNotaIA, RespostaNotaIA } from "@/lib/integrations/ia/contratos"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000

export function linkPainelDoRascunho(rascunhoId: string) {
  const base = env().APP_URL.replace(/\/$/, "")
  return `${base}/estoque?vista=nota&rascunho=${encodeURIComponent(rascunhoId)}`
}

function resumir(
  rascunho: {
    id: string
    origem: "PAINEL" | "ASSISTENTE"
    status: "ABERTO" | "PARCIAL" | "CONCLUIDO" | "EXPIRADO"
    estabelecimento: string | null
    dataNota: Date | null
    fornecedorId: string | null
    compraId: string | null
    expiraEm: Date
    itens: unknown
  },
): ResumoRascunhoCompra {
  const itens = rascunho.itens as ItemRascunhoCompra[]
  const { casados, pendentes, totalCentavos } = separarItensDoRascunho(itens)
  return {
    id: rascunho.id,
    origem: rascunho.origem,
    status: rascunho.status,
    estabelecimento: rascunho.estabelecimento,
    dataNota: rascunho.dataNota ? daDataDoBanco(rascunho.dataNota) : null,
    fornecedorId: rascunho.fornecedorId,
    compraId: rascunho.compraId,
    expiraEm: rascunho.expiraEm.toISOString(),
    itens,
    casados,
    pendentes,
    totalCentavos,
  }
}

async function carregarCatalogo(tx: TransacaoDoTenant, fornecedorId?: string | null) {
  const [insumos, fornecedores, apelidos] = await Promise.all([
    tx.insumo.findMany({
      where: { ativo: true },
      select: {
        id: true,
        nome: true,
        unidadeBase: true,
        custoPorUnidadeBaseCentavos: true,
        embalagemQtde: true,
      },
    }),
    tx.fornecedor.findMany({ where: { ativo: true }, select: { id: true, nome: true } }),
    tx.apelidoInsumo.findMany({
      where: fornecedorId
        ? { OR: [{ escopoFornecedor: "" }, { escopoFornecedor: fornecedorId }] }
        : undefined,
      select: { textoNormalizado: true, insumoId: true, escopoFornecedor: true },
    }),
  ])
  return { insumos, fornecedores, apelidos }
}

export function montarItensDoRascunho(
  itensNota: readonly ItemNotaIA[],
  insumos: readonly { id: string; nome: string }[],
  apelidos: readonly { textoNormalizado: string; insumoId: string; escopoFornecedor: string }[],
  fornecedorId?: string | null,
): ItemRascunhoCompra[] {
  return itensNota.map((item, indice) => {
    const sugestaoBruta = corresponderInsumoDaNota(item.descricao, insumos, apelidos, fornecedorId)
    return {
      chave: `linha-${indice}`,
      descricao: item.descricao,
      quantidade: item.quantidade,
      unidade: item.unidade,
      precoTotalCentavos: item.precoTotalCentavos,
      embalagemQuantidade: item.embalagemQuantidade,
      embalagemUnidade: item.embalagemUnidade,
      status: "PENDENTE" as const,
      sugestao: sugestaoBruta
        ? {
            insumoId: sugestaoBruta.id,
            nome: sugestaoBruta.nome,
            confianca: sugestaoBruta.confianca,
            origem: sugestaoBruta.origem,
          }
        : null,
    }
  })
}

export async function criarRascunhoDeCompra(params: {
  tenantId: string
  userId: string
  origem: "PAINEL" | "ASSISTENTE"
  proposta: RespostaNotaIA
  fornecedorId?: string | null
}) {
  const db = prismaDoTenant(params.tenantId)
  return db.$transaction(async (tx) => {
    const sugerido = params.fornecedorId
      ?? sugerirFornecedorDaNota(params.proposta.estabelecimento, await tx.fornecedor.findMany({
        where: { ativo: true },
        select: { id: true, nome: true },
      }))
    const { insumos, apelidos } = await carregarCatalogo(tx, sugerido)
    const itens = montarItensDoRascunho(params.proposta.itens, insumos, apelidos, sugerido)
    const agora = new Date()
    const rascunho = await tx.rascunhoCompra.create({
      data: {
        tenantId: params.tenantId,
        origem: params.origem,
        estabelecimento: params.proposta.estabelecimento,
        dataNota: params.proposta.data ? paraDataDoBanco(params.proposta.data as ISODateString) : null,
        fornecedorId: sugerido,
        itens: itens as unknown as Prisma.InputJsonValue,
        criadoPorId: params.userId,
        expiraEm: new Date(agora.getTime() + SETE_DIAS_MS),
      },
    })
    return resumir(rascunho)
  })
}

type DbRascunho = Pick<TransacaoDoTenant, "rascunhoCompra">

export async function obterRascunhoDeCompra(
  tenantId: string,
  id: string,
  db: DbRascunho = prismaDoTenant(tenantId),
) {
  const rascunho = await db.rascunhoCompra.findFirst({ where: { id } })
  if (!rascunho) throw naoEncontrado("Rascunho de compra")
  if (rascunho.expiraEm <= new Date() && rascunho.status !== "CONCLUIDO") {
    if (rascunho.status !== "EXPIRADO") {
      await db.rascunhoCompra.update({ where: { id }, data: { status: "EXPIRADO" } })
      rascunho.status = "EXPIRADO"
    }
    throw new ErroDeNegocio(410, "RASCUNHO_EXPIRADO", "Este rascunho expirou. Envie a nota novamente.")
  }
  return resumir(rascunho)
}

export async function registrarApelidosDasDescricoes(
  tx: TransacaoDoTenant,
  tenantId: string,
  pares: readonly { descricao: string; insumoId: string; fornecedorId?: string | null }[],
) {
  for (const par of pares) {
    const textoNormalizado = normalizarTextoDeCorrespondencia(par.descricao)
    if (!textoNormalizado) continue
    const escopoFornecedor = par.fornecedorId ?? ""
    await tx.apelidoInsumo.upsert({
      where: {
        tenantId_textoNormalizado_escopoFornecedor: {
          tenantId,
          textoNormalizado,
          escopoFornecedor,
        },
      },
      create: {
        tenantId,
        insumoId: par.insumoId,
        textoNormalizado,
        escopoFornecedor,
        fornecedorId: par.fornecedorId || null,
      },
      update: {
        insumoId: par.insumoId,
        fornecedorId: par.fornecedorId || null,
      },
    })
  }
}

export async function marcarItensRegistradosNoRascunho(
  tenantId: string,
  rascunhoId: string,
  chavesRegistradas: readonly string[],
  compraId: string,
) {
  const db = prismaDoTenant(tenantId)
  return db.$transaction(async (tx) => {
    const rascunho = await tx.rascunhoCompra.findFirst({ where: { id: rascunhoId } })
    if (!rascunho) throw naoEncontrado("Rascunho de compra")
    const itens = (rascunho.itens as ItemRascunhoCompra[]).map((item) =>
      chavesRegistradas.includes(item.chave) ? { ...item, status: "REGISTRADO" as const } : item,
    )
    const status = statusAposRegistro(itens)
    const atualizado = await tx.rascunhoCompra.update({
      where: { id: rascunhoId },
      data: {
        itens: itens as unknown as Prisma.InputJsonValue,
        status,
        compraId: rascunho.compraId ?? compraId,
      },
    })
    return resumir(atualizado)
  })
}

export async function fecharRascunhoAposPainel(
  tenantId: string,
  rascunhoId: string,
  compraId: string,
  paresApelido: readonly { descricao: string; insumoId: string }[],
  fornecedorId: string | null,
) {
  const db = prismaDoTenant(tenantId)
  return db.$transaction(async (tx) => {
    const rascunho = await tx.rascunhoCompra.findFirst({ where: { id: rascunhoId } })
    if (!rascunho) throw conflito("RASCUNHO_AUSENTE", "Rascunho não encontrado para fechar.")
    await registrarApelidosDasDescricoes(
      tx,
      tenantId,
      paresApelido.map((par) => ({ ...par, fornecedorId })),
    )
    const itens = (rascunho.itens as ItemRascunhoCompra[]).map((item) =>
      item.status === "PENDENTE" ? { ...item, status: "REGISTRADO" as const } : item,
    )
    return resumir(await tx.rascunhoCompra.update({
      where: { id: rascunhoId },
      data: {
        itens: itens as unknown as Prisma.InputJsonValue,
        status: "CONCLUIDO",
        compraId,
        fornecedorId,
      },
    }))
  })
}
