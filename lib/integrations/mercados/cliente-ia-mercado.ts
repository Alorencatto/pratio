import type { ConfiguracaoIaMercado } from "./ia-mercado"

export function conteudoMensagemChatIA(conteudo: unknown): string | null {
  if (typeof conteudo === "string" && conteudo.trim()) return conteudo
  if (!Array.isArray(conteudo)) return null
  const texto = conteudo
    .map((parte) => {
      if (typeof parte === "string") return parte
      if (parte && typeof parte === "object" && "text" in parte && typeof parte.text === "string") {
        return parte.text
      }
      return ""
    })
    .join("")
    .trim()
  return texto || null
}

export function corpoChatIaMercado(
  configuracao: ConfiguracaoIaMercado,
  modelo: string,
  instrucaoSistema: string,
  entradaUsuario: string,
): Record<string, unknown> {
  return {
    model: modelo,
    temperature: 0,
    messages: [
      { role: "system", content: instrucaoSistema },
      { role: "user", content: entradaUsuario },
    ],
    ...(configuracao.provedor === "openrouter" ? { usage: { include: true } } : {}),
  }
}
