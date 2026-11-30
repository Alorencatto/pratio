import type { TipoCategoria, TipoOperacao } from "@/lib/generated/prisma/enums"

export interface CategoriaPadrao {
  tipo: TipoCategoria
  nome: string
  ordem: number
}

/**
 * Categorias padrão por tipo de operação (seção 9.5). A lista exata é uma PROPOSTA: o documento não
 * a detalha. Ela é copiada para o tenant no onboarding e pode ser editada depois.
 */
export const CATEGORIAS_PADRAO: Readonly<Record<TipoOperacao, readonly CategoriaPadrao[]>> = {
  MARMITA_FIT: [
    { tipo: "PRODUTO", nome: "Marmitas", ordem: 1 },
    { tipo: "PRODUTO", nome: "Lanches", ordem: 2 },
    { tipo: "INSUMO", nome: "Proteínas", ordem: 1 },
    { tipo: "INSUMO", nome: "Carboidratos", ordem: 2 },
    { tipo: "INSUMO", nome: "Vegetais e legumes", ordem: 3 },
    { tipo: "INSUMO", nome: "Temperos e condimentos", ordem: 4 },
    { tipo: "INSUMO", nome: "Embalagens", ordem: 5 },
  ],
  MARMITA_TRADICIONAL: [
    { tipo: "PRODUTO", nome: "Marmitas", ordem: 1 },
    { tipo: "PRODUTO", nome: "Acompanhamentos", ordem: 2 },
    { tipo: "INSUMO", nome: "Proteínas", ordem: 1 },
    { tipo: "INSUMO", nome: "Carboidratos", ordem: 2 },
    { tipo: "INSUMO", nome: "Vegetais e legumes", ordem: 3 },
    { tipo: "INSUMO", nome: "Temperos e condimentos", ordem: 4 },
    { tipo: "INSUMO", nome: "Embalagens", ordem: 5 },
  ],
  DOCERIA: [
    { tipo: "PRODUTO", nome: "Bolos", ordem: 1 },
    { tipo: "PRODUTO", nome: "Tortas", ordem: 2 },
    { tipo: "PRODUTO", nome: "Doces", ordem: 3 },
    { tipo: "INSUMO", nome: "Farinhas e açúcares", ordem: 1 },
    { tipo: "INSUMO", nome: "Laticínios e ovos", ordem: 2 },
    { tipo: "INSUMO", nome: "Chocolates e coberturas", ordem: 3 },
    { tipo: "INSUMO", nome: "Frutas", ordem: 4 },
    { tipo: "INSUMO", nome: "Embalagens", ordem: 5 },
  ],
  OUTRO: [
    { tipo: "PRODUTO", nome: "Geral", ordem: 1 },
    { tipo: "INSUMO", nome: "Matérias-primas", ordem: 1 },
    { tipo: "INSUMO", nome: "Embalagens", ordem: 2 },
  ],
}
