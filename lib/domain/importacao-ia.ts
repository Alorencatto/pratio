import type { ItemImportacaoIA } from "@/lib/integrations/ia/contratos";

export function montarDadosInsumoDaImportacao(
  item: Pick<
    ItemImportacaoIA,
    "nome" | "quantidadeEmbalagem" | "unidade" | "precoCentavos"
  >,
) {
  const unidadeBruta = (item.unidade ?? "UN").toUpperCase();
  const unidadeEntrada = ["G", "KG", "ML", "L", "UN"].includes(unidadeBruta)
    ? unidadeBruta
    : "UN";

  return {
    nome: item.nome,
    tipo: "INGREDIENTE" as const,
    categoriaId: null,
    unidadeEntrada,
    embalagemQuantidade: item.quantidadeEmbalagem ?? 1,
    embalagemPrecoCentavos:
      item.precoCentavos && item.precoCentavos > 0 ? item.precoCentavos : 1,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    ativo: true,
  };
}
