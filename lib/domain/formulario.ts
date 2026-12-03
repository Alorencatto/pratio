export type ErrosDeFormulario = Record<string, string | undefined>

export interface MensagemDeErroDoFormulario {
  campo: string
  mensagem: string
  abaId: string
}

export interface EstadoDeFormulario {
  abaParaAbrir: string
  abasComErro: string[]
  mensagens: MensagemDeErroDoFormulario[]
}

/** Escolhe a primeira aba com erro na ordem dos campos recebidos. */
export function estadoDeFormulario({
  erros,
  mapaDeCampoParaAba,
  abaAtiva,
}: {
  erros: ErrosDeFormulario
  mapaDeCampoParaAba: Record<string, string>
  abaAtiva: string
}): EstadoDeFormulario {
  const mensagens = Object.entries(erros)
    .filter(([, mensagem]) => Boolean(mensagem))
    .map(([campo, mensagem]) => ({ campo, mensagem: mensagem as string, abaId: mapaDeCampoParaAba[campo] }))
    .filter((erro) => Boolean(erro.abaId)) as MensagemDeErroDoFormulario[]
  const abasComErro = [...new Set(mensagens.map((erro) => erro.abaId))]
  return { abaParaAbrir: abasComErro[0] ?? abaAtiva, abasComErro, mensagens }
}
