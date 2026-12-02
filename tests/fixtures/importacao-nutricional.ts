export const loteNutricionalSintetico = {
  fonte: {
    codigo: "SINTETICA",
    nome: "Fonte sintética de testes",
    versao: "2026-01",
    url: "https://example.com/fonte-sintetica",
    checksum: "sha256:fixture-sintetica-2026-01",
    termosVerificados: true,
    termosVerificadosEm: "2026-12-02T12:00:00.000Z",
    atribuicao: "Fonte sintética de testes do Pratio.",
  },
  alimentos: [
    {
      codigoFonte: "SINT-001",
      nome: "Alimento sintético",
      categoria: "Teste",
      baseNutricional: "CRU" as const,
      nutrientes: [
        { chave: "calorias", valor: "100", estado: "CONHECIDO" as const, unidade: "KCAL" as const },
        { chave: "vitamina_b12", valor: null, estado: "TRACO" as const, unidade: "UG" as const },
        { chave: "sodio", valor: null, estado: "DESCONHECIDO" as const, unidade: "MG" as const },
      ],
    },
  ],
} as const
