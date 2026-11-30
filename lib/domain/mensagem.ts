export function renderizarMensagem(texto: string, vars: { cliente: string; numero: number | string; negocio: string; total: number; link?: string }): string {
  let resultado = texto
  if (!vars.link) resultado = resultado.split(/(?<=[.!?])\s+/).filter((frase) => !frase.includes("{{link}}")).join(" ")
  return resultado.replaceAll("{{cliente}}", vars.cliente).replaceAll("{{numero}}", String(vars.numero)).replaceAll("{{negocio}}", vars.negocio)
    .replaceAll("{{total}}", new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(vars.total / 100).replace(/\u00a0/g, " "))
    .replaceAll("{{link}}", vars.link ?? "").replace(/\s{2,}/g, " ").replace(/\s+([,.!?])/g, "$1").trim()
}
export function linkWhatsApp(telefoneE164: string, texto: string): string {
  return `https://wa.me/${telefoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`
}
