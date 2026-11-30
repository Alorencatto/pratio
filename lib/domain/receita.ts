import { paraUnidadeBase, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"

export function custoDoItemDeInsumo(
  item: { quantidade: number; unidade: UnidadeDeEntrada; quantidadeEhBruta: boolean },
  insumo: { custoPorUnidadeBaseCentavos: number; fatorCorrecao: number; unidadeBase: UnidadeBase },
): { custoCentavos: number; qtdeBrutaBase: number; qtdeLiquidaBase: number } {
  const base = paraUnidadeBase(item.quantidade, item.unidade)
  if (item.unidade === "G" || item.unidade === "KG" ? insumo.unidadeBase !== "G" : item.unidade === "ML" || item.unidade === "L" ? insumo.unidadeBase !== "ML" : insumo.unidadeBase !== "UN") {
    throw new Error("A unidade do item é incompatível com a unidade base do insumo.")
  }
  if (!Number.isFinite(insumo.fatorCorrecao) || insumo.fatorCorrecao < 1) throw new Error("O fator de correção precisa ser maior ou igual a 1.")
  const qtdeBrutaBase = item.quantidadeEhBruta ? base : base * insumo.fatorCorrecao
  const qtdeLiquidaBase = item.quantidadeEhBruta ? base / insumo.fatorCorrecao : base
  return { custoCentavos: qtdeBrutaBase * insumo.custoPorUnidadeBaseCentavos, qtdeBrutaBase, qtdeLiquidaBase }
}

export function custoDoItemDeSubReceita(quantidade: number, custoPorRendimentoCentavos: number): number {
  if (!Number.isFinite(quantidade) || quantidade <= 0) throw new Error("A quantidade do item precisa ser maior que zero.")
  return quantidade * custoPorRendimentoCentavos
}

export function custoDaReceita(custosDosItens: number[], rendimentoBase: number, perdaPercent: number) {
  if (!Number.isFinite(rendimentoBase) || rendimentoBase <= 0) throw new Error("O rendimento precisa ser maior que zero.")
  if (!Number.isFinite(perdaPercent) || perdaPercent < 0 || perdaPercent >= 100) throw new Error("A perda precisa ser menor que 100%.")
  const custoTotalCentavos = custosDosItens.reduce((total, custo) => total + custo, 0)
  const rendimentoUtil = rendimentoBase * (1 - perdaPercent / 100)
  return { custoTotalCentavos, rendimentoUtil, custoPorRendimentoCentavos: custoTotalCentavos / rendimentoUtil }
}

export type ItemDeReceitaValidacao = { subReceitaId?: string | null }
export function validarSubReceitas(receitaId: string, itens: ItemDeReceitaValidacao[], mapaDeReceitas: Map<string, ItemDeReceitaValidacao[]>): void {
  const subIds = itens.map((item) => item.subReceitaId).filter((id): id is string => Boolean(id))
  if (subIds.includes(receitaId)) throw new Error("Uma receita não pode ser sub-receita dela mesma.")
  const visitados = new Set<string>()
  const visitar = (id: string, profundidade: number): void => {
    if (id === receitaId) throw new Error("Ciclo de receitas não é permitido.")
    if (visitados.has(id)) return
    visitados.add(id)
    const filhos = mapaDeReceitas.get(id) ?? []
    if (profundidade > 1 || filhos.some((filho) => filho.subReceitaId)) throw new Error("Sub-receitas de sub-receitas não são permitidas.")
    for (const filho of filhos) if (filho.subReceitaId) visitar(filho.subReceitaId, profundidade + 1)
  }
  for (const id of subIds) visitar(id, 1)
}
