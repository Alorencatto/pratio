/** Compartilha link via Web Share API quando disponível, ou copia para a área de transferência. */
export async function compartilharLink({
  titulo,
  url,
}: {
  titulo: string
  url: string
}): Promise<"compartilhado" | "copiado" | "cancelado"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title: titulo, text: `${titulo}: faça seu pedido`, url })
      return "compartilhado"
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === "AbortError") return "cancelado"
    }
  }
  await navigator.clipboard.writeText(url)
  return "copiado"
}
