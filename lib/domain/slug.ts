/** Rotas e nomes que não podem virar slug de tenant (seção 7.4). */
export const SLUGS_RESERVADOS: ReadonlySet<string> = new Set([
  "admin",
  "api",
  "app",
  "login",
  "logout",
  "cadastro",
  "precos",
  "loja",
  "hoje",
  "pedidos",
  "produtos",
  "receitas",
  "insumos",
  "cardapios",
  "clientes",
  "compras",
  "entregas",
  "estoque",
  "financeiro",
  "producao",
  "configuracoes",
  "equipe",
  "convites",
  "onboarding",
  "esqueci-senha",
  "redefinir-senha",
  "verificar-email",
  "pedido",
  "checkout",
  "static",
  "assets",
  "public",
  "health",
  "suporte",
  "ajuda",
  "termos",
  "privacidade",
  "www",
])

const TAMANHO_MIN = 3
const TAMANHO_MAX = 40

/** "Doces da Ana & Cia." → "doces-da-ana-cia". Remove acentos, símbolos e hífens repetidos. */
export function gerarSlugBase(nome: string): string {
  const base = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, TAMANHO_MAX)
    .replace(/-+$/g, "")
  return base
}

export function slugEhValido(slug: string): boolean {
  return (
    slug.length >= TAMANHO_MIN &&
    slug.length <= TAMANHO_MAX &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    !SLUGS_RESERVADOS.has(slug)
  )
}

/**
 * Candidatos em ordem: o slug base (se válido) e depois `base-2`, `base-3`... O chamador escolhe o
 * primeiro que não existe no banco.
 */
export function* candidatosDeSlug(nome: string): Generator<string> {
  const base = gerarSlugBase(nome)
  const raiz = base.length >= TAMANHO_MIN ? base : "negocio"
  if (slugEhValido(raiz)) yield raiz
  for (let n = 2; n < 1000; n++) {
    const sufixo = `-${n}`
    const candidato = `${raiz.slice(0, TAMANHO_MAX - sufixo.length).replace(/-+$/g, "")}${sufixo}`
    if (slugEhValido(candidato)) yield candidato
  }
}
