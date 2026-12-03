import { describe, expect, it, vi } from "vitest";
import {
  exigirLimiteMensalIA,
  registrarUsoIA,
  verificarLimiteMensalIA,
} from "@/lib/services/ia/uso-e-limites";
import { extrairPropostasImportacaoInsumos } from "@/lib/services/ia/importacao-insumos";
import type { ProvedorIA } from "@/lib/integrations/ia/provedor";

const findManyMock = vi.fn();
const createMock = vi.fn();
const insumoFindManyMock = vi.fn();

vi.mock("@/lib/tenant/prisma-tenant", () => ({
  prismaDoTenant: vi.fn((tenantId: string) => ({
    auditLog: {
      findMany: (args: unknown) => findManyMock(tenantId, args),
      create: (args: unknown) => createMock(tenantId, args),
    },
    insumo: {
      findMany: (args: unknown) => insumoFindManyMock(tenantId, args),
    },
  })),
}));

describe("IA — Isolamento entre tenants e limites", () => {
  it("consulta e registra uso escopado estritamente pelo tenantId", async () => {
    findManyMock.mockResolvedValueOnce([{ depois: { custoCentavos: 1200 } }]);
    const resumo = await verificarLimiteMensalIA("tenant-a");

    expect(findManyMock).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        where: expect.objectContaining({ tenantId: "tenant-a", acao: "IA_USO" }),
      }),
    );
    expect(resumo.gastoCentavos).toBe(1200);
    expect(resumo.permitido).toBe(true);

    await registrarUsoIA({
      tenantId: "tenant-b",
      usuarioId: "user-b",
      funcionalidade: "OCR_ROTULO",
      uso: {
        provedor: "ocr-nucleo",
        modelo: "ocr-rotulo-v1",
        tokensEntrada: 0,
        tokensSaida: 0,
        custoCentavos: 1,
        latenciaMs: 120,
      },
    });

    expect(createMock).toHaveBeenCalledWith(
      "tenant-b",
      expect.objectContaining({
        data: expect.objectContaining({ tenantId: "tenant-b" }),
      }),
    );
  });

  it("bloqueia chamadas quando o limite mensal do tenant foi atingido", async () => {
    findManyMock.mockResolvedValueOnce([{ depois: { custoCentavos: 5000 } }]);
    await expect(exigirLimiteMensalIA("tenant-a")).rejects.toMatchObject({
      codigo: "IA_LIMITE_ATINGIDO",
    });
  });

  it("verifica duplicatas apenas nos insumos do próprio tenant e desmarca baixa confiança", async () => {
    findManyMock.mockResolvedValueOnce([]);
    insumoFindManyMock.mockResolvedValueOnce([
      { id: "ins-1", nome: "Peito de Frango" },
    ]);

    const provedorMock: ProvedorIA = {
      nome: "mock",
      gerarEstruturado: vi.fn().mockResolvedValue({
        dados: {
          itens: [
            {
              nome: "Peito de frango",
              quantidadeEmbalagem: 5,
              unidade: "kg",
              precoCentavos: 8990,
              categoria: "Proteínas",
              confianca: 0.92,
            },
            {
              nome: "Tempero duvidoso",
              quantidadeEmbalagem: null,
              unidade: null,
              precoCentavos: null,
              categoria: null,
              confianca: 0.4,
            },
          ],
        },
        uso: {
          provedor: "mock",
          modelo: "mock-v1",
          tokensEntrada: 50,
          tokensSaida: 40,
          custoCentavos: 1,
          latenciaMs: 80,
        },
      }),
    };

    const { propostas } = await extrairPropostasImportacaoInsumos(
      "tenant-a",
      "user-a",
      "5kg peito de frango 89,90",
      provedorMock,
    );

    expect(insumoFindManyMock).toHaveBeenCalledWith(
      "tenant-a",
      expect.objectContaining({
        where: expect.objectContaining({ tenantId: "tenant-a" }),
      }),
    );
    expect(propostas[0].duplicataId).toBe("ins-1");
    expect(propostas[0].selecionado).toBe(true);
    expect(propostas[1].selecionado).toBe(false);
  });
});
