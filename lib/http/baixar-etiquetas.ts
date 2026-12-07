export async function buscarPdfDeEtiquetas(url: string, signal?: AbortSignal) {
  const resposta = await fetch(url, { signal, cache: "no-store" })
  if (!resposta.ok) throw new Error("Não foi possível gerar a etiqueta. Tente de novo.")
  return {
    arquivo: await resposta.blob(),
    avisoLogo: resposta.headers.has("X-Pratio-Aviso-Logo"),
  }
}

export function salvarPdfDeEtiquetas(arquivo: Blob, nome: string) {
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement("a")
  link.href = url
  link.download = nome
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
