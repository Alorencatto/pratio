import { unidadeBaseDe, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { formatarNumero } from "@/lib/domain/formatacao"

export type Unidade = UnidadeDeEntrada

/** Insumo ou receita que pode entrar na composição; `unidade` é a unidade base dele (G, ML ou UN). */
export interface OpcaoDeComposicao {
  id: string
  nome: string
  tipo: string
  unidade: Unidade
}

export interface ItemDeComposicao {
  insumoId: string | null
  receitaId: string | null
  quantidade: number
  unidade: Unidade
  ordem: number
}

const COMPATIVEIS: Record<"G" | "ML" | "UN", Unidade[]> = { G: ["G", "KG"], ML: ["ML", "L"], UN: ["UN"] }

/** Unidades em que a quantidade pode ser digitada para um item de base `unidade` (massa e volume não se misturam). */
export function unidadesCompativeis(unidade: Unidade): Unidade[] {
  return COMPATIVEIS[unidadeBaseDe(unidade)]
}

/**
 * Monta o item com a quantidade e a unidade que o produtor escolheu.
 * Antes o formulário gravava a unidade base do insumo e descartava a escolhida: 0,2 KG virava 0,2 G.
 * Devolve null quando falta opção, a quantidade não é positiva ou a unidade não combina com o item.
 */
export function criarItemDeComposicao(
  opcao: OpcaoDeComposicao | undefined,
  quantidade: number,
  unidade: Unidade,
  ordem: number,
): ItemDeComposicao | null {
  if (!opcao || !Number.isFinite(quantidade) || quantidade <= 0) return null
  if (!unidadesCompativeis(opcao.unidade).includes(unidade)) return null
  const ehReceita = opcao.tipo === "RECEITA"
  return { insumoId: ehReceita ? null : opcao.id, receitaId: ehReceita ? opcao.id : null, quantidade, unidade, ordem }
}

/**
 * Unidade ao escolher um item: sempre a base dele (G, ML ou UN). Manter a anterior levava o próximo
 * item a herdar KG sem o produtor perceber (200 de creme de leite viravam 200 KG).
 */
export function unidadeAoEscolher(opcao: OpcaoDeComposicao | undefined, atual: Unidade): Unidade {
  return opcao ? opcao.unidade : atual
}

/** Remove o item e renumera a ordem. */
export function removerItem<T extends { ordem: number }>(itens: T[], indice: number): T[] {
  return itens.filter((_, n) => n !== indice).map((item, ordem) => ({ ...item, ordem }))
}

/** Quantidade no padrão brasileiro (0,15; 1.580), até 3 casas como no banco. */
export function formatarQuantidade(valor: number): string {
  return formatarNumero(valor, { max: 3 })
}
