import { paraDataDoBanco } from "@/lib/domain/datas"
import {
  JANELA_RENDIMENTOS,
  LIMIAR_DESVIO_RENDIMENTO_PADRAO,
  resumirRendimentoReal,
} from "@/lib/domain/rendimento-real"
import { podeAcessarProducao, podeVerCusto } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import type { DadosRegistrarRendimento } from "@/lib/schemas/rendimento-real"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { obterReceita, atualizarReceita } from "./receitas"

/** Registra rendimento real medido na cozinha (#204). */
export async function registrarRendimentoReal(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  dados: DadosRegistrarRendimento,
) {
  if (!podeAcessarProducao(papel)) throw semPermissao()
  const db = prismaDoTenant(tenantId)
  const receita = await db.receita.findFirst({
    where: { id: dados.receitaId, ativo: true },
    select: { id: true },
  })
  if (!receita) throw naoEncontrado("Receita")
  if (dados.ordemProducaoId) {
    const ordem = await db.ordemProducao.findFirst({
      where: { id: dados.ordemProducaoId },
      select: { id: true },
    })
    if (!ordem) throw naoEncontrado("Ordem de produção")
  }

  const registro = await db.rendimentoRegistrado.create({
    data: {
      tenantId,
      receitaId: dados.receitaId,
      ordemProducaoId: dados.ordemProducaoId,
      data: paraDataDoBanco(dados.data),
      qtdeEsperada: dados.qtdeEsperada.toFixed(3),
      qtdeReal: dados.qtdeReal.toFixed(3),
      userId,
    },
    select: { id: true },
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "RendimentoRegistrado",
    entidadeId: registro.id,
    acao: "CRIAR",
    depois: {
      receitaId: dados.receitaId,
      qtdeEsperada: dados.qtdeEsperada,
      qtdeReal: dados.qtdeReal,
      data: dados.data,
    },
  })
  return { id: registro.id }
}

/** Resumo dos últimos N rendimentos para a ficha da receita. */
export async function obterResumoRendimentoDaReceita(
  tenantId: string,
  receitaId: string,
  limiarPercentual = LIMIAR_DESVIO_RENDIMENTO_PADRAO,
) {
  const db = prismaDoTenant(tenantId)
  const receita = await db.receita.findFirst({
    where: { id: receitaId },
    select: { rendimentoQtde: true, rendimentoUnidade: true },
  })
  if (!receita) throw naoEncontrado("Receita")

  const registros = await db.rendimentoRegistrado.findMany({
    where: { receitaId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: JANELA_RENDIMENTOS,
    select: { qtdeEsperada: true, qtdeReal: true },
  })

  const resumo = resumirRendimentoReal(
    registros.map((r) => ({
      qtdeEsperada: r.qtdeEsperada.toNumber(),
      qtdeReal: r.qtdeReal.toNumber(),
    })),
    receita.rendimentoQtde.toNumber(),
    limiarPercentual,
  )

  return {
    rendimentoFicha: receita.rendimentoQtde.toNumber(),
    unidade: receita.rendimentoUnidade,
    resumo,
  }
}

/**
 * Aplica a média real como novo rendimento da ficha.
 * shortcut: sem ReceitaVersao (#203), sobrescreve a ficha atual; quando #203 existir, criar versão.
 */
export async function aplicarRendimentoMedioNaFicha(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  receitaId: string,
) {
  if (!podeVerCusto(papel)) throw semPermissao()
  const { resumo, unidade } = await obterResumoRendimentoDaReceita(tenantId, receitaId)
  if (!resumo) {
    throw new ErroDeNegocio(422, "SEM_RENDIMENTOS", "Não há rendimentos registrados para atualizar a ficha.")
  }

  const atual = await obterReceita(tenantId, receitaId, true)
  if (!atual) throw naoEncontrado("Receita")
  const dados = {
    nome: atual.nome,
    descricao: atual.descricao ?? undefined,
    modoPreparo: atual.modoPreparo ?? undefined,
    rendimentoQtde: resumo.mediaReal,
    rendimentoUnidade: unidade as "G" | "ML" | "UN",
    perdaPercent: atual.perdaPercent,
    tempoPreparoMin: atual.tempoPreparoMin,
    validadeDias: atual.validadeDias,
    ativo: atual.ativo,
    itens: atual.itens.map((i) => ({
      insumoId: i.insumoId,
      subReceitaId: i.subReceitaId,
      quantidade: i.quantidade,
      unidade: i.unidade,
      quantidadeEhBruta: i.quantidadeEhBruta,
      ordem: i.ordem,
    })),
  }
  // shortcut: sem ReceitaVersao (#203), Atualizar ficha sobrescreve; quando #203 existir, criar versão.
  await atualizarReceita(tenantId, userId, receitaId, dados)
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "Receita",
    entidadeId: receitaId,
    acao: "ATUALIZAR_RENDIMENTO_REAL",
    depois: { rendimentoAnterior: resumo.esperadoFicha, rendimentoNovo: resumo.mediaReal, amostras: resumo.amostras },
  })
  return { rendimentoQtde: resumo.mediaReal, unidade }
}
