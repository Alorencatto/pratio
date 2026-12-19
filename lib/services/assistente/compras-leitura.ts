import type { ContextoAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { formatarReais } from "@/lib/domain/rotulos"
import { PAPEIS_QUE_EDITAM_CATALOGO, podeVerCusto } from "@/lib/domain/permissoes"
import { ErroDeNegocio, semPermissao } from "@/lib/http/erros"
import { ErroIA } from "@/lib/integrations/ia/contratos"
import type { RespostaNotaIA } from "@/lib/integrations/ia/contratos"
import { extrairItensDaNota } from "@/lib/services/ia/importar-nota"
import {
  criarRascunhoDeCompra,
  linkPainelDoRascunho,
} from "@/lib/services/rascunhos-compra"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

type DbCompraAssistente = Pick<TransacaoDoTenant, "tenantModulo">

export async function exigirAcessoCompraAssistente(
  ctx: { tenantId: string; papel: ContextoAssistente["papel"] },
  db: DbCompraAssistente = prismaDoTenant(ctx.tenantId),
) {
  if (!PAPEIS_QUE_EDITAM_CATALOGO.includes(ctx.papel) || !podeVerCusto(ctx.papel)) {
    throw semPermissao()
  }
  const modulos = await db.tenantModulo.findMany({
    where: { ativo: true },
    select: { modulo: true },
  })
  if (!modulos.some((linha) => linha.modulo === "ESTOQUE")) throw semPermissao()
}

export function erroIaParaHttp(erro: ErroIA): ErroDeNegocio {
  const status =
    erro.codigo === "IA_LIMITE_ATINGIDO"
      ? 429
      : erro.codigo === "IA_GUARDRAIL" || erro.codigo === "IA_RESPOSTA_INVALIDA"
        ? 422
        : erro.codigo === "IA_TIMEOUT"
          ? 504
          : 503
  return new ErroDeNegocio(status, erro.codigo, erro.message)
}

export async function lerCompraPorImagem(
  ctx: ContextoAssistente,
  arquivo: Blob,
  mimeType: string,
  nomeArquivo?: string,
) {
  await exigirAcessoCompraAssistente(ctx)
  let proposta: RespostaNotaIA
  try {
    proposta = await extrairItensDaNota({
      tenantId: ctx.tenantId,
      usuarioId: ctx.userId,
      arquivo,
      mimeType,
      nomeArquivo,
    })
  } catch (erro) {
    if (erro instanceof ErroIA) throw erroIaParaHttp(erro)
    throw erro
  }
  return finalizarLeitura(ctx, proposta)
}

export async function lerCompraPorItens(
  ctx: ContextoAssistente,
  proposta: RespostaNotaIA,
) {
  await exigirAcessoCompraAssistente(ctx)
  return finalizarLeitura(ctx, proposta)
}

async function finalizarLeitura(ctx: ContextoAssistente, proposta: RespostaNotaIA) {
  if (!proposta.itens.length) {
    throw new ErroDeNegocio(422, "NOTA_SEM_ITENS", "Nenhum item foi identificado na nota.")
  }
  const rascunho = await criarRascunhoDeCompra({
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    origem: "ASSISTENTE",
    proposta: {
      ...proposta,
      data: proposta.data ?? hojeNoFuso(ctx.timezone),
    },
  })
  const linkPainel = linkPainelDoRascunho(rascunho.id)
  const texto = [
    `Li ${rascunho.itens.length} item(ns).`,
    `${rascunho.casados.length} casado(s) com confiança alta; ${rascunho.pendentes.length} pendente(s).`,
    `Total estimado: ${formatarReais(rascunho.totalCentavos)}.`,
    rascunho.pendentes.length
      ? `Pendentes podem ser terminados no painel: ${linkPainel}`
      : "Confirme a compra no chat para registrar os itens casados.",
  ].join("\n")
  return {
    ok: true as const,
    dados: {
      rascunhoId: rascunho.id,
      fornecedorId: rascunho.fornecedorId,
      estabelecimento: rascunho.estabelecimento,
      data: (rascunho.dataNota ?? hojeNoFuso(ctx.timezone)) as ISODateString,
      casados: rascunho.casados,
      pendentes: rascunho.pendentes,
      totalCentavos: rascunho.totalCentavos,
      linkPainel,
    },
    texto,
  }
}
