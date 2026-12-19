const rotuloOcorrencia: Record<string, string> = {
  GERADO: "Pedido gerado",
  NAO_GERADO: "Não gerado",
  PULAR: "Ocorrência pulada",
  PRAZO_EXPIRADO: "Prazo expirado",
  BLOQUEADO: "Geração bloqueada",
}

export function ultimoResultadoDaRecorrencia(historico: { acao: string; motivo?: string }[]) {
  const ultimo = historico[0]
  if (!ultimo) return null
  return `${rotuloOcorrencia[ultimo.acao] ?? ultimo.acao}${ultimo.motivo ? " · " + ultimo.motivo : ""}`
}
