export interface ItemDeNavegacao {
  label: string
  href: string
  /** Rotas das próximas fatias aparecem desabilitadas até existirem. */
  emBreve?: boolean
}

export interface SecaoDeNavegacao {
  titulo: string
  itens: ItemDeNavegacao[]
}

/** Navegação do produtor (seção 21.6). Cada item vira clicável quando a fatia correspondente entra. */
export const NAVEGACAO_DO_TENANT: SecaoDeNavegacao[] = [
  { titulo: "Operação", itens: [
    { label: "Hoje", href: "/hoje" },
    { label: "Pedidos", href: "/pedidos", emBreve: true },
    { label: "Cardápios", href: "/cardapios", emBreve: true },
  ] },
  { titulo: "Catálogo", itens: [
    { label: "Produtos", href: "/produtos", emBreve: true },
    { label: "Receitas", href: "/receitas", emBreve: true },
    { label: "Insumos", href: "/insumos", emBreve: true },
  ] },
  { titulo: "Negócio", itens: [
    { label: "Clientes", href: "/clientes", emBreve: true },
    { label: "Configuração inicial", href: "/onboarding" },
    { label: "Configurações", href: "/configuracoes" },
  ] },
]

export const NAVEGACAO_DA_PLATAFORMA: SecaoDeNavegacao[] = [
  { titulo: "Plataforma", itens: [{ label: "Negócios", href: "/admin" }] },
]
