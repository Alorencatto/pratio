import { CHAVES_ALERGENICOS, type ChaveAlergenico, type EstadoAlergenico } from "@/lib/domain/alergenicos"

/** Preenche todos os alergênicos com Contém; só preserva Pode conter / Não contém já definidos. */
export function estadosPadraoDaRevisao(
  alergenicos: Array<{ chave: ChaveAlergenico; estado: EstadoAlergenico }> = [],
): Record<ChaveAlergenico, EstadoAlergenico> {
  const estados = Object.fromEntries(CHAVES_ALERGENICOS.map((chave) => [chave, "CONTEM"])) as Record<ChaveAlergenico, EstadoAlergenico>
  for (const item of alergenicos) {
    if (item.estado === "PODE_CONTER" || item.estado === "NAO_CONTEM") estados[item.chave] = item.estado
  }
  return estados
}

export function prepararRevisao(ingredientes: string[], alergenicos: Array<{ chave: ChaveAlergenico; estado: EstadoAlergenico }>) {
  return { ingredientes: ingredientes.map((item) => item.trim()).filter(Boolean), alergenicos }
}

export function validarRevisao(ingredientes: string[], estados: Partial<Record<ChaveAlergenico, EstadoAlergenico>>) {
  const padrao = estadosPadraoDaRevisao(
    CHAVES_ALERGENICOS.flatMap((chave) => {
      const estado = estados[chave]
      return estado ? [{ chave, estado }] : []
    }),
  )
  const registros = CHAVES_ALERGENICOS.map((chave) => ({ chave, estado: padrao[chave] }))
  const dados = prepararRevisao(ingredientes, registros)
  let erroIngredientes = ""
  if (!dados.ingredientes.length) erroIngredientes = "Informe pelo menos um ingrediente."
  else if (dados.ingredientes.length > 200) erroIngredientes = "Informe até 200 ingredientes."
  else if (dados.ingredientes.some((item) => item.length > 120)) erroIngredientes = "Use até 120 caracteres por ingrediente."
  return { dados, pendentes: [] as ChaveAlergenico[], erroIngredientes }
}

export function agruparAlergenicosParaLeitura(alergenicos: Array<{ chave: ChaveAlergenico; estado: EstadoAlergenico }>) {
  return {
    contem: alergenicos.filter((item) => item.estado === "CONTEM"),
    podeConter: alergenicos.filter((item) => item.estado === "PODE_CONTER"),
    // Não contém fica de fora do resumo visual — só importa o que entra no rótulo.
  }
}
