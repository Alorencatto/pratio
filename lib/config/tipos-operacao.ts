import type { TipoOperacao } from "@/lib/generated/prisma/enums"

/** Tipos de operação do onboarding (seção 4). Os rótulos são os mostrados ao produtor. */
export const TIPOS_DE_OPERACAO: Readonly<Record<TipoOperacao, { rotulo: string; descricao: string }>> = {
  MARMITA_FIT: { rotulo: "Marmitas fit", descricao: "Refeições com macros e metas nutricionais." },
  MARMITA_TRADICIONAL: { rotulo: "Marmitas tradicionais", descricao: "Refeições do dia a dia, com entrega." },
  DOCERIA: { rotulo: "Doceria", descricao: "Bolos, tortas e doces, geralmente sob encomenda." },
  OUTRO: { rotulo: "Outro", descricao: "Um ponto de partida simples, que você ajusta depois." },
}

export const TIPOS_DE_OPERACAO_LISTA = Object.keys(TIPOS_DE_OPERACAO) as TipoOperacao[]
