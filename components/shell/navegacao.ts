import { podeAcessarAgenda, podeAcessarClientes, podeAcessarEstoque, podeAcessarEntregas, podeAcessarProducao, podeOperarPacotes, podeVerCusto } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"

/** Cookie (não sensível) com a preferência de menu lateral recolhido; lido no servidor para não piscar na carga. */
export const COOKIE_MENU_RECOLHIDO = "pratio_menu_recolhido"

/** Cookie (não sensível) que esconde o banner de confirmação de e-mail por 7 dias. Lido no servidor para o HTML bater com a hidratação. */
export const COOKIE_BANNER_EMAIL_DISPENSADO = "pratio_banner_email_dispensado"

export type NomeDoIconeDeNavegacao =
  | "hoje"
  | "pedidos"
  | "agenda"
  | "producao"
  | "entregas"
  | "cardapios"
  | "produtos"
  | "receitas"
  | "insumos"
  | "fornecedores"
  | "compras"
  | "estoque"
  | "financeiro"
  | "custosIndiretos"
  | "assinatura"
  | "clientes"
  | "onboarding"
  | "configuracoes"
  | "equipe"
  | "negocios"
  | "planos"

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
      { label: "Agenda", href: "/agenda", icone: "agenda" },
      { label: "Produção", href: "/producao", icone: "producao" },
      { label: "Recorrências", href: "/recorrencias", icone: "pedidos" },
      { label: "Entregas", href: "/entregas", icone: "entregas" },
      { label: "Cardápios", href: "/cardapios", icone: "cardapios" },
    ],
  },
  {
    titulo: "Catálogo",
    itens: [
      { label: "Produtos", href: "/produtos", icone: "produtos" },
      { label: "Receitas", href: "/receitas", icone: "receitas" },
      { label: "Estoque", href: "/estoque", icone: "estoque" },
      { label: "Insumos", href: "/insumos", icone: "insumos" },
      { label: "Fornecedores", href: "/fornecedores", icone: "fornecedores" },
      { label: "Compras", href: "/compras", icone: "compras" },
    ],
  },
  {
    titulo: "Negócio",
    itens: [
      { label: "Assinatura", href: "/assinatura", icone: "assinatura" },
      { label: "Financeiro", href: "/financeiro", icone: "financeiro" },
      { label: "Custos indiretos", href: "/financeiro/custos-indiretos", icone: "custosIndiretos" },
      { label: "Clientes", href: "/clientes", icone: "clientes" },
      { label: "Pacotes", href: "/pacotes", icone: "produtos" },
      { label: "Configuração inicial", href: "/onboarding", icone: "onboarding" },
      { label: "Configurações", href: "/configuracoes", icone: "configuracoes" },
      { label: "Equipe", href: "/equipe", icone: "equipe" },
    ],
  },
]

/**
 * Filtra itens futuros, oculta "Configuração inicial" depois que o onboarding foi concluído (RF-003) e
 * respeita as permissões por papel para Produção (D50), Entregas (RF-603) e Clientes (RF-701).
 */
export function navegacaoDoTenant({
  onboardingConcluido,
  papel, estoqueAtivo = false, financeiroAtivo = false, recorrenciasAtivas = false,
}: {
  onboardingConcluido: boolean
  papel?: PapelMembro
  estoqueAtivo?: boolean
  financeiroAtivo?: boolean
  recorrenciasAtivas?: boolean
}): SecaoDeNavegacao[] {
  return NAVEGACAO_DO_TENANT.map((secao) => ({
    ...secao,
    itens: secao.itens.filter(
      (item) =>
        !item.emBreve &&
        !(item.href === "/estoque" && (!estoqueAtivo || !papel || !podeAcessarEstoque(papel))) &&
        !(item.href === "/financeiro" && (!financeiroAtivo || !papel || !podeVerCusto(papel))) &&
        !(item.href === "/financeiro/custos-indiretos" && (!financeiroAtivo || !papel || !podeVerCusto(papel))) &&
        !(item.href === "/recorrencias" && (!recorrenciasAtivas || !papel || !podeAcessarClientes(papel))) &&
        !(item.href === "/assinatura" && (!papel || !podeVerCusto(papel))) &&
        !(item.href === "/compras" && (!papel || !podeVerCusto(papel))) &&
        !(onboardingConcluido && item.href === "/onboarding") &&
        !(item.href === "/producao" && papel !== undefined && !podeAcessarProducao(papel)) &&
        !(item.href === "/entregas" && papel !== undefined && !podeAcessarEntregas(papel)) &&
        !(item.href === "/clientes" && papel !== undefined && !podeAcessarClientes(papel)) &&
        !(item.href === "/pacotes" && papel !== undefined && !podeOperarPacotes(papel)) &&
        !(item.href === "/agenda" && papel !== undefined && !podeAcessarAgenda(papel)) &&
        !((item.href === "/equipe" || item.href === "/onboarding") && papel !== undefined && papel !== "DONO"),
    ),
  })).filter((secao) => secao.itens.length > 0)
}

export const NAVEGACAO_DA_PLATAFORMA: SecaoDeNavegacao[] = [
  {
    titulo: "Plataforma",
    itens: [
      { label: "Negócios", href: "/admin", icone: "negocios" },
      { label: "Planos", href: "/admin/planos", icone: "planos" },
    ],
  },
]
