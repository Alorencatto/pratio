import { obterCalculoNutricional, recalcularProdutoNutricional } from "@/lib/services/nutricao"

/** Se o cache do produto está DESATUALIZADO, tenta recalcular antes de exibir ou validar o rótulo. */
export async function garantirCalculoNutricionalDoProduto(tenantId: string, produtoId: string) {
  const atual = await obterCalculoNutricional(tenantId, produtoId)
  if (!atual || atual.estado !== "DESATUALIZADO") return atual
  try {
    return await recalcularProdutoNutricional(tenantId, produtoId)
  } catch {
    return atual
  }
}
