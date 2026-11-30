/** Cookie (não sensível) com a preferência de menu lateral recolhido; lido no servidor para não piscar na carga. */
export const COOKIE_MENU_RECOLHIDO = "pratio_menu_recolhido"

export type NomeDoIconeDeNavegacao =
  | "hoje"
  | "pedidos"
  | "cardapios"
  | "produtos"
  | "receitas"
  | "insumos"
  | "clientes"
  | "onboarding"
  | "configuracoes"
  | "negocios"

export interface ItemDeNavegacao {
  label: string
  href: string
  /** Ícone mostrado com o menu lateral recolhido. */
  icone: NomeDoIconeDeNavegacao
  /** Rotas das próximas fatias aparecem desabilitadas até existirem. */
  emBreve?: boolean
}

export interface SecaoDeNavegacao {
  titulo: string
  itens: ItemDeNavegacao[]
}

/** Navegação do produtor (seção 21.6). Cada item vira clicável quando a fatia correspondente entra. */
export const NAVEGACAO_DO_TENANT: SecaoDeNavegacao[] = [
  {
    titulo: "Operação",
    itens: [
      { label: "Hoje", href: "/hoje", icone: "hoje" },
      { label: "Pedidos", href: "/pedidos", icone: "pedidos" },
      { label: "Cardápios", href: "/cardapios", icone: "cardapios" },
    ],
  },
  {
    titulo: "Catálogo",
    itens: [
      { label: "Produtos", href: "/produtos", icone: "produtos" },
      { label: "Receitas", href: "/receitas", icone: "receitas" },
      { label: "Insumos", href: "/insumos", icone: "insumos" },
    ],
  },
  {
    titulo: "Negócio",
    itens: [
      { label: "Clientes", href: "/clientes", icone: "clientes", emBreve: true },
      { label: "Configuração inicial", href: "/onboarding", icone: "onboarding" },
      { label: "Configurações", href: "/configuracoes", icone: "configuracoes" },
    ],
  },
]

/** Filtra itens futuros e oculta "Configuração inicial" depois que o onboarding foi concluído (RF-003). */
export function navegacaoDoTenant({
  onboardingConcluido,
}: {
  onboardingConcluido: boolean
}): SecaoDeNavegacao[] {
  return NAVEGACAO_DO_TENANT.map((secao) => ({
    ...secao,
    itens: secao.itens.filter(
      (item) => !item.emBreve && !(onboardingConcluido && item.href === "/onboarding"),
    ),
  })).filter((secao) => secao.itens.length > 0)
}

export const NAVEGACAO_DA_PLATAFORMA: SecaoDeNavegacao[] = [
  { titulo: "Plataforma", itens: [{ label: "Negócios", href: "/admin", icone: "negocios" }] },
]
