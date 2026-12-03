import { describe, expect, it } from "vitest";
import { montarDadosInsumoDaImportacao } from "@/lib/domain/importacao-ia";
import { esquemaInsumo } from "@/lib/schemas/insumo";

describe("confirmação da importação assistida de insumos", () => {
  it("monta um payload aceito pelo cadastro, incluindo ativo", () => {
    const dados = montarDadosInsumoDaImportacao({
      nome: "Peito de frango",
      quantidadeEmbalagem: 5,
      unidade: "kg",
      precoCentavos: 8990,
    });

    expect(dados.ativo).toBe(true);
    expect(esquemaInsumo.safeParse(dados).success).toBe(true);
  });
});
