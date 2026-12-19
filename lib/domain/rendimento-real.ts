import { paraUnidadeBase, unidadeBaseDe, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"

/** Janela padrão da média de rendimento real (#204). */
export const JANELA_RENDIMENTO_PADRAO = 5
/** Limiar padrão de alerta de desvio, em percentual (#204). */
export const LIMIAR_ALERTA_RENDIMENTO_PADRAO = 10

export type RegistroDeRendimento = {
  qtdeEsperada: number
  qtdeReal: number
}

export type ResumoDeRendimento = {
  quantidadeRegistros: number
  janela: number
  mediaObservada: number | null
  rendimentoFicha: number
  desvioPercent: number | null
  alerta: boolean
}

function exigirPositivo(valor: number, mensagem: string): void {
  if (!Number.isFinite(valor) || valor <= 0) throw new Error(mensagem)
}

/** Converte o rendimento observado de um lote para a escala da ficha. */
export function rendimentoObservadoNaFicha(
  registro: RegistroDeRendimento,
  rendimentoFicha: number,
): number {
  exigirPositivo(registro.qtdeEsperada, "A quantidade esperada precisa ser maior que zero.")
  exigirPositivo(registro.qtdeReal, "A quantidade real precisa ser maior que zero.")
  exigirPositivo(rendimentoFicha, "O rendimento da ficha precisa ser maior que zero.")
  return rendimentoFicha * (registro.qtdeReal / registro.qtdeEsperada)
}

/** Média dos últimos N registros, já na escala da ficha. Não altera a ficha. */
export function mediaDosUltimosRendimentos(
  registrosMaisRecentesPrimeiro: readonly RegistroDeRendimento[],
  rendimentoFicha: number,
  janela = JANELA_RENDIMENTO_PADRAO,
): number | null {
  if (!Number.isInteger(janela) || janela < 1) throw new Error("A janela da média precisa ser um inteiro maior que zero.")
  const amostra = registrosMaisRecentesPrimeiro.slice(0, janela)
  if (amostra.length === 0) return null
  const soma = amostra.reduce((total, registro) => total + rendimentoObservadoNaFicha(registro, rendimentoFicha), 0)
  return soma / amostra.length
}

/** Desvio absoluto da média em relação à ficha, em percentual. */
export function desvioDeRendimentoPercent(media: number, rendimentoFicha: number): number {
  exigirPositivo(media, "A média de rendimento precisa ser maior que zero.")
  exigirPositivo(rendimentoFicha, "O rendimento da ficha precisa ser maior que zero.")
  return (Math.abs(media - rendimentoFicha) / rendimentoFicha) * 100
}

export function alertaDeDesvioDeRendimento(desvioPercent: number, limiarPercent: number): boolean {
  if (!Number.isFinite(desvioPercent) || desvioPercent < 0) throw new Error("O desvio precisa ser um percentual válido.")
  if (!Number.isFinite(limiarPercent) || limiarPercent < 0) throw new Error("O limiar precisa ser um percentual válido.")
  return desvioPercent > limiarPercent
}

export function resumirRendimentoReal(
  registrosMaisRecentesPrimeiro: readonly RegistroDeRendimento[],
  rendimentoFicha: number,
  opcoes: { janela?: number; limiarPercent?: number } = {},
): ResumoDeRendimento {
  const janela = opcoes.janela ?? JANELA_RENDIMENTO_PADRAO
  const limiarPercent = opcoes.limiarPercent ?? LIMIAR_ALERTA_RENDIMENTO_PADRAO
  const mediaObservada = mediaDosUltimosRendimentos(registrosMaisRecentesPrimeiro, rendimentoFicha, janela)
  const desvioPercent = mediaObservada === null ? null : desvioDeRendimentoPercent(mediaObservada, rendimentoFicha)
  return {
    quantidadeRegistros: Math.min(registrosMaisRecentesPrimeiro.length, janela),
    janela,
    mediaObservada,
    rendimentoFicha,
    desvioPercent,
    alerta: desvioPercent !== null && alertaDeDesvioDeRendimento(desvioPercent, limiarPercent),
  }
}

export type ReceitaParaRendimentoEsperado = {
  id: string
  nome: string
  rendimentoQtde: number
  rendimentoUnidade: UnidadeDeEntrada
  perdaPercent: number
  itens: readonly { subReceitaId?: string | null; quantidade: number; unidade: UnidadeDeEntrada }[]
}

export type ProdutoParaRendimentoEsperado = {
  id: string
  itens: readonly { receitaId?: string | null; quantidade: number; unidade: UnidadeDeEntrada }[]
}

export type RendimentoEsperadoDaReceita = {
  receitaId: string
  nome: string
  qtdeEsperada: number
  unidade: UnidadeBase
}

function rendimentoUtilBase(receita: ReceitaParaRendimentoEsperado): number {
  const rendimento = paraUnidadeBase(receita.rendimentoQtde, receita.rendimentoUnidade)
  const perda = Number.isFinite(receita.perdaPercent) ? receita.perdaPercent : 0
  if (perda < 0 || perda >= 100) throw new Error("A perda precisa ser menor que 100%.")
  return rendimento * (1 - perda / 100)
}

function somar(mapa: Map<string, number>, id: string, quantidade: number): void {
  mapa.set(id, (mapa.get(id) ?? 0) + quantidade)
}

/**
 * Quantidade esperada de cada receita e sub-receita para o que foi (ou será) produzido no dia.
 * A ficha só muda depois, com confirmação.
 */
export function rendimentosEsperadosDoDia(
  produtos: ReadonlyMap<string, ProdutoParaRendimentoEsperado>,
  receitas: ReadonlyMap<string, ReceitaParaRendimentoEsperado>,
  producao: readonly { produtoId: string; quantidade: number }[],
): RendimentoEsperadoDaReceita[] {
  const totais = new Map<string, number>()

  const incluirReceita = (receitaId: string, quantidadeNaUnidadeDoItem: number, unidade: UnidadeDeEntrada) => {
    const receita = receitas.get(receitaId)
    if (!receita) return
    if (unidadeBaseDe(unidade) !== unidadeBaseDe(receita.rendimentoUnidade)) {
      throw new Error("A unidade do item não corresponde ao rendimento da receita.")
    }
    const necessario = paraUnidadeBase(quantidadeNaUnidadeDoItem, unidade)
    somar(totais, receita.id, necessario)
    const util = rendimentoUtilBase(receita)
    if (util <= 0) return
    const fator = necessario / util
    for (const item of receita.itens) {
      if (!item.subReceitaId) continue
      incluirReceita(item.subReceitaId, item.quantidade * fator, item.unidade)
    }
  }

  for (const linha of producao) {
    if (!Number.isFinite(linha.quantidade) || linha.quantidade <= 0) continue
    const produto = produtos.get(linha.produtoId)
    if (!produto) continue
    for (const item of produto.itens) {
      if (!item.receitaId) continue
      incluirReceita(item.receitaId, item.quantidade * linha.quantidade, item.unidade)
    }
  }

  return [...totais.entries()]
    .map(([receitaId, qtdeEsperada]) => {
      const receita = receitas.get(receitaId)!
      return {
        receitaId,
        nome: receita.nome,
        qtdeEsperada: Math.round(qtdeEsperada * 1000) / 1000,
        unidade: unidadeBaseDe(receita.rendimentoUnidade),
      }
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
}
