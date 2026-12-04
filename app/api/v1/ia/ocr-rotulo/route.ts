import { NextResponse } from "next/server";
import { rota } from "@/lib/http/rota";
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes";
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards";
import { ErroIA } from "@/lib/integrations/ia/contratos";
import { extrairMacrosDeRotulo } from "@/lib/services/ia/ocr-rotulo";

/** RF-108 / RF-1101 (IA.2 #52): OCR de rótulo nutricional gerando proposta editável. */
export const POST = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO]);
  const formData = await request.formData();
  const arquivo = formData.get("imagem");

  if (!(arquivo instanceof Blob)) {
    return NextResponse.json(
      { erro: "Envie uma imagem no campo 'imagem'." },
      { status: 400 },
    );
  }

  try {
    const proposta = await extrairMacrosDeRotulo({
      tenantId: contexto.tenantId,
      usuarioId: contexto.userId,
      arquivo,
      mimeType: arquivo.type,
      nomeArquivo: arquivo instanceof File ? arquivo.name : "rotulo.jpg",
    });
    return NextResponse.json({ proposta });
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
}, { corpo: "multipart" });
