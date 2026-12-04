import { CHAVES_ALERGENICOS, type ChaveAlergenico, type EstadoAlergenico } from "@/lib/domain/alergenicos"

export function prepararRevisao(ingredientes: string, alergenicos: Array<{ chave: ChaveAlergenico; estado: EstadoAlergenico }>) {
  return { ingredientes: ingredientes.split(",").map((item) => item.trim()).filter(Boolean), alergenicos }
}

export function validarRevisao(texto: string, estados: Partial<Record<ChaveAlergenico, EstadoAlergenico>>) {
  const registros = CHAVES_ALERGENICOS.map((chave) => ({ chave, estado: estados[chave] ?? "DESCONHECIDO" }))
  const dados = prepararRevisao(texto, registros)
  const pendentes = registros.filter(({ estado }) => estado === "DESCONHECIDO").map(({ chave }) => chave)
  let erroIngredientes = ""
  if (!dados.ingredientes.length) erroIngredientes = "Informe pelo menos um ingrediente."
  else if (dados.ingredientes.length > 200) erroIngredientes = "Informe até 200 ingredientes."
  else if (dados.ingredientes.some((item) => item.length > 120)) erroIngredientes = "Use até 120 caracteres por ingrediente."
  return { dados, pendentes, erroIngredientes }
}
