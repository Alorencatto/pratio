import type { ContextoAssistente } from "@/lib/auth/assistente"
import { canalParaOrigem } from "@/lib/auth/assistente"
import { quantidadeNaBaseDaNota } from "@/lib/domain/nota-de-compra"
import type { ItemRascunhoCompra } from "@/lib/domain/rascunho-compra"
import { formatarReais } from "@/lib/domain/rotulos"
import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { exigirAcessoCompraAssistente } from "@/lib/services/assistente/compras-leitura"
import { cancelarCompra, registrarCompra } from "@/lib/services/compras-registradas"
import {
  linkPainelDoRascunho,
  marcarItensRegistradosNoRascunho,
  obterRascunhoDeCompra,
  registrarApelidosDasDescricoes,
} from "@/lib/services/rascunhos-compra"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import { randomUUID } from "node:crypto"

import {
  type AtorAcao,
  type EntradaAcao,
  gravarAcao,
} from "./acoes-nucleo"

type ItemEscolhido = {
  chave: string
  insumoId: string
  descricao: string
  quantidade: string
  unidadeBase: "G" | "ML" | "UN"
  precoTotalCentavos: number
  atualizaCusto: true
  variacaoPercentual: number | null
  alertaVariacao: boolean
}

export type PreviaDeCompra = {
  rascunhoId: string
  compraId: string
  fornecedorId: string | null
  fornecedorNome: string | null
  data: string
  itens: ItemEscolhido[]
  pendentes: { chave: string; descricao: string }[]
  totalCentavos: number
  alertas: string[]
  linkPainel: string | null
  texto: string
}

function resolverItensParaRegistro(
  rascunhoItens: ItemRascunhoCompra[],
  escolhas: { chave: string; insumoId?: string }[] | undefined,
) {
  const porChave = new Map(rascunhoItens.map((item) => [item.chave, item]))
  if (escolhas?.length) {
    return escolhas.map((escolha) => {
      const item = porChave.get(escolha.chave)
      if (!item || item.status !== "PENDENTE") {
        throw new ErroDeNegocio(422, "ITEM_INVALIDO", `Item ${escolha.chave} não está pendente no rascunho.`)
      }
      const insumoId = escolha.insumoId ?? item.sugestao?.insumoId
      if (!insumoId) {
        throw new ErroDeNegocio(422, "ITEM_SEM_INSUMO", `Informe o insumo para ${item.descricao}.`)
      }
      return { item, insumoId }
    })
  }
  return rascunhoItens
    .filter((item) => item.status === "PENDENTE" && item.sugestao?.confianca === "ALTA")
    .map((item) => ({ item, insumoId: item.sugestao!.insumoId }))
}

export async function prepararCompra(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: Extract<EntradaAcao, { tipo: "COMPRA_REGISTRAR" }>,
  _ator: AtorAcao,
  chavePreparo: string,
  agora: Date,
) {
  await exigirAcessoCompraAssistente(ctx, tx)
  const rascunho = await obterRascunhoDeCompra(ctx.tenantId, entrada.parametros.rascunhoId, tx)
  if (rascunho.status === "CONCLUIDO" || rascunho.status === "EXPIRADO") {
    throw conflito("RASCUNHO_ENCERRADO", "Este rascunho já foi encerrado.")
  }

  const selecionados = resolverItensParaRegistro(rascunho.itens, entrada.parametros.itens)
  if (!selecionados.length) {
    throw new ErroDeNegocio(
      422,
      "SEM_ITENS_CASADOS",
      "Não há itens com confiança alta. Termine no painel ou escolha os insumos.",
    )
  }

  const ids = [...new Set(selecionados.map((s) => s.insumoId))]
  const insumos = await tx.insumo.findMany({
    where: { id: { in: ids }, ativo: true },
    select: { id: true, nome: true, unidadeBase: true, custoPorUnidadeBaseCentavos: true },
  })
  if (insumos.length !== ids.length) throw naoEncontrado("Um ou mais insumos ativos")
  const porId = new Map(insumos.map((insumo) => [insumo.id, insumo]))

  const fornecedorId = entrada.parametros.fornecedorId === undefined
    ? rascunho.fornecedorId
    : entrada.parametros.fornecedorId
  const fornecedor = fornecedorId
    ? await tx.fornecedor.findFirst({
        where: { id: fornecedorId, ativo: true },
        select: { id: true, nome: true },
      })
    : null
  if (fornecedorId && !fornecedor) throw naoEncontrado("Fornecedor ativo")

  const data = entrada.parametros.data ?? rascunho.dataNota
  if (!data) throw new ErroDeNegocio(422, "DATA_OBRIGATORIA", "Informe a data da compra.")

  const itens: ItemEscolhido[] = []
  const alertas: string[] = []
  for (const { item, insumoId } of selecionados) {
    const insumo = porId.get(insumoId)!
    if (item.quantidade === null || !item.unidade || item.precoTotalCentavos === null) {
      throw new ErroDeNegocio(
        422,
        "ITEM_INCOMPLETO",
        `${item.descricao}: quantidade, unidade e preço são obrigatórios.`,
      )
    }
    const quantidade = quantidadeNaBaseDaNota(
      item.quantidade,
      item.unidade,
      insumo.unidadeBase as "G" | "ML" | "UN",
    )
    if (!quantidade) {
      throw new ErroDeNegocio(
        422,
        "UNIDADE_INCOMPATIVEL",
        `${item.descricao}: unidade incompatível com ${insumo.nome}.`,
      )
    }
    const custoAtual = Number(insumo.custoPorUnidadeBaseCentavos.toString())
    const custoNovo = item.precoTotalCentavos / Number(quantidade)
    const variacao = custoAtual > 0 ? variacaoDePreco(String(custoAtual), String(custoNovo)) : null
    if (variacao?.alerta) {
      alertas.push(`${insumo.nome}: custo varia ${variacao.percentual.toFixed(1)}% (acima de 10%).`)
    }
    itens.push({
      chave: item.chave,
      insumoId,
      descricao: item.descricao,
      quantidade,
      unidadeBase: insumo.unidadeBase as "G" | "ML" | "UN",
      precoTotalCentavos: item.precoTotalCentavos,
      atualizaCusto: true,
      variacaoPercentual: variacao?.percentual ?? null,
      alertaVariacao: Boolean(variacao?.alerta),
    })
  }

  const pendentes = rascunho.itens
    .filter((item) => item.status === "PENDENTE" && !itens.some((escolhido) => escolhido.chave === item.chave))
    .map((item) => ({ chave: item.chave, descricao: item.descricao }))

  const totalCentavos = itens.reduce((soma, item) => soma + item.precoTotalCentavos, 0)
  const linkPainel = pendentes.length ? linkPainelDoRascunho(rascunho.id) : null
  const previa: PreviaDeCompra = {
    rascunhoId: rascunho.id,
    compraId: randomUUID(),
    fornecedorId: fornecedor?.id ?? null,
    fornecedorNome: fornecedor?.nome ?? null,
    data,
    itens,
    pendentes,
    totalCentavos,
    alertas,
    linkPainel,
    texto: [
      `Registrar compra de ${itens.length} item(ns)${fornecedor ? ` em ${fornecedor.nome}` : ""}.`,
      `Total ${formatarReais(totalCentavos)} em ${data}.`,
      ...alertas,
      pendentes.length ? `${pendentes.length} pendente(s) ficam para o painel: ${linkPainel}` : null,
      "Confirma? A compra fica lançada; o estoque só muda no recebimento.",
    ].filter(Boolean).join("\n"),
  }
  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

/** Confirma/desfaz fora da tx da ação: `registrarCompra`/`cancelarCompra` usam transação própria. */
export async function concluirCompraStandalone(
  ctx: ContextoAssistente,
  ator: AtorAcao,
  acao: {
    id: string
    status: string
    previa: unknown
    resultado: unknown
    executadaEm: Date | null
  },
  desfazer: boolean,
  agora: Date,
) {
  await exigirAcessoCompraAssistente(ctx)
  const previa = acao.previa as PreviaDeCompra
  const db = prismaDoTenant(ctx.tenantId)

  if (desfazer) {
    const resultado = acao.resultado as { compraId?: string } | null
    const compraId = resultado?.compraId ?? previa.compraId
    await cancelarCompra(ctx.tenantId, ator.userId, compraId)
    await db.acaoAssistente.update({ where: { id: acao.id }, data: { status: "DESFEITA" } })
    return { status: "DESFEITA" as const, compraId, texto: "Compra cancelada." }
  }

  const registro = await registrarCompra(ctx.tenantId, ator.userId, {
    id: previa.compraId,
    data: previa.data as `${number}-${number}-${number}`,
    fornecedorId: previa.fornecedorId,
    observacoes: `Registrado pelo assistente (${canalParaOrigem(ctx.canal)})`,
    itens: previa.itens.map((item) => ({
      insumoId: item.insumoId,
      unidadeBase: item.unidadeBase,
      quantidade: item.quantidade,
      precoTotalCentavos: item.precoTotalCentavos,
      atualizaCusto: true,
    })),
  })

  await db.$transaction(async (tx) => {
    await registrarApelidosDasDescricoes(
      tx,
      ctx.tenantId,
      previa.itens.map((item) => ({
        descricao: item.descricao,
        insumoId: item.insumoId,
        fornecedorId: previa.fornecedorId,
      })),
    )
    await tx.auditLog.create({
      data: {
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        entidade: "Compra",
        entidadeId: registro.compra.id,
        acao: "CRIAR_ASSISTENTE",
        depois: {
          origem: "ASSISTENTE",
          canal: ctx.canal,
          vinculoId: ctx.vinculoId,
          acaoId: acao.id,
          totalCentavos: previa.totalCentavos,
        },
      },
    })
  })

  await marcarItensRegistradosNoRascunho(
    ctx.tenantId,
    previa.rascunhoId,
    previa.itens.map((item) => item.chave),
    registro.compra.id,
  )

  const resultado = {
    status: "EXECUTADA" as const,
    compraId: registro.compra.id,
    rascunhoId: previa.rascunhoId,
    totalCentavos: previa.totalCentavos,
    pendentes: previa.pendentes.length,
    linkPainel: previa.linkPainel,
    texto: previa.pendentes.length
      ? `Compra lançada. Termine ${previa.pendentes.length} pendente(s) no painel: ${previa.linkPainel}`
      : "Compra lançada. Confira o recebimento no painel para atualizar o estoque.",
  }

  await db.acaoAssistente.update({
    where: { id: acao.id },
    data: { status: "EXECUTADA", resultado, executadaEm: agora },
  })
  return resultado
}
