import { NextResponse } from "next/server";
import { z } from "zod";
import { rota } from "@/lib/http/rota";
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes";
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards";
import { ErroIA } from "@/lib/integrations/ia/contratos";
import { extrairPropostasImportacaoInsumos } from "@/lib/services/ia/importacao-insumos";

const EsquemaRequisicao = z.object({
  texto: z.string().trim().min(3).max(12000),
});

/** IA.1 (#51): extrai propostas de insumos e preços para revisão humana antes de gravar. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO]);
  const { texto } = EsquemaRequisicao.parse(corpo);

  try {
    const resultado = await extrairPropostasImportacaoInsumos(
      contexto.tenantId,
      contexto.userId,
      texto,
    );
    return NextResponse.json(resultado);
  } catch (erro) {
    if (erro instanceof ErroIA) {
      const status =
        erro.codigo === "IA_LIMITE_ATINGIDO"
          ? 429
          : erro.codigo === "IA_GUARDRAIL"
            ? 400
            : 503;
      return NextResponse.json(
        { erro: erro.message, codigo: erro.codigo },
        { status },
      );
    }
    throw erro;
  }
});
