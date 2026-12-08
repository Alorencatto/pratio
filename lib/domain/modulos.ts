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

export type ComparacaoDeModulo = {
  modulo: Modulo
  ativoNoTenant: boolean
  incluidoNoPlano: boolean
  diverge: boolean
}

/** Compara `TenantModulo` com `PlanoSaas.modulosIncluidos` (RF-010). */
export function compararModulosComPlano(
  ativosNoTenant: readonly Modulo[],
  inclusosNoPlano: readonly Modulo[],
): ComparacaoDeModulo[] {
  const tenant = new Set(ativosNoTenant)
  const plano = new Set(inclusosNoPlano)
  return MODULOS_OPCIONAIS.map((modulo) => {
    const ativoNoTenant = tenant.has(modulo)
    const incluidoNoPlano = plano.has(modulo)
    return { modulo, ativoNoTenant, incluidoNoPlano, diverge: ativoNoTenant !== incluidoNoPlano }
  })
}

/** Estado alvo ao aplicar os módulos do plano no tenant. */
export function estadoDosModulosDoPlano(inclusosNoPlano: readonly Modulo[]): Record<Modulo, boolean> {
  const ativos = new Set(inclusosNoPlano)
  return Object.fromEntries(MODULOS_OPCIONAIS.map((m) => [m, ativos.has(m)])) as Record<Modulo, boolean>
}
