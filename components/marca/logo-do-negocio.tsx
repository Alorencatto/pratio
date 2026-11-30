import { Avatar } from "@astryxdesign/core/Avatar"

interface LogoDoNegocioProps {
  nome: string
  logoUrl?: string | null
  tamanho?: "sm" | "md" | "lg"
}

/** Logo do tenant com iniciais como fallback, usado em superfícies públicas e autenticadas. */
export function LogoDoNegocio({ nome, logoUrl, tamanho = "md" }: LogoDoNegocioProps) {
  return <Avatar src={logoUrl ?? ""} name={nome} alt={`Logo de ${nome}`} shape="rounded" size={tamanho} tooltip={false} />
}
