import { Banner } from "@astryxdesign/core/Banner"

import { ErroApi } from "@/lib/http/cliente"

/** Aplica no RHF os erros de campo devolvidos pela API (422) e devolve o texto geral, se houver. */
export function mensagemGeralDoErro(erro: unknown, aplicarCampo: (campo: string, mensagem: string) => void): string {
  if (erro instanceof ErroApi) {
    const detalhes = erro.errosDeCampo
    if (erro.status === 422 && detalhes.length) {
      for (const d of detalhes) aplicarCampo(d.campo, d.mensagem)
      return ""
    }
    return erro.message
  }
  return "Algo deu errado. Tente novamente."
}

export function BannerDeErro({ mensagem }: { mensagem: string }) {
  if (!mensagem) return null
  return <Banner status="error" title={mensagem} />
}
