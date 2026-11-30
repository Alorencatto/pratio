import type { Modulo, TipoOperacao } from "@/lib/generated/prisma/enums"

/** Módulos que podem ser ligados ou desligados. O CORE (insumos, receitas, produtos, pedidos...) é sempre ativo (seção 4). */
export const MODULOS_OPCIONAIS: readonly Modulo[] = ["NUTRICAO", "ENTREGAS", "ASSINATURAS", "ESTOQUE", "FINANCEIRO"]

/** Padrão por tipo de operação (tabela da seção 4). ESTOQUE começa desligado em todos os tipos. */
const MODULOS_PADRAO: Readonly<Record<TipoOperacao, readonly Modulo[]>> = {
  MARMITA_FIT: ["NUTRICAO", "ENTREGAS", "ASSINATURAS", "FINANCEIRO"],
  MARMITA_TRADICIONAL: ["ENTREGAS", "ASSINATURAS", "FINANCEIRO"],
  DOCERIA: ["FINANCEIRO"],
  OUTRO: ["FINANCEIRO"],
}

/** Módulos ativos por padrão para o tipo escolhido no onboarding. */
export function modulosPadraoDoTipo(tipo: TipoOperacao): Modulo[] {
  return [...MODULOS_PADRAO[tipo]]
}

/** Mapa completo (todos os módulos opcionais) para gravar em `TenantModulo`. */
export function estadoDosModulos(tipo: TipoOperacao): Record<Modulo, boolean> {
  const ativos = new Set(modulosPadraoDoTipo(tipo))
  return Object.fromEntries(MODULOS_OPCIONAIS.map((m) => [m, ativos.has(m)])) as Record<Modulo, boolean>
}
