import type { RespostaOCRIA } from "@/lib/integrations/ia/contratos";
import { consultarServicoOCR } from "@/lib/integrations/ia/ocr";
import { exigirLimiteMensalIA, registrarUsoIA } from "@/lib/services/ia/uso-e-limites";

export async function extrairMacrosDeRotulo(params: {
  tenantId: string;
  usuarioId: string;
  arquivo: Blob;
  mimeType: string;
  nomeArquivo?: string;
}): Promise<RespostaOCRIA> {
  await exigirLimiteMensalIA(params.tenantId);

  const { dados, uso } = await consultarServicoOCR({
    tenantId: params.tenantId,
    arquivo: params.arquivo,
    mimeType: params.mimeType,
    nomeArquivo: params.nomeArquivo,
  });

  await registrarUsoIA({
    tenantId: params.tenantId,
    usuarioId: params.usuarioId,
    funcionalidade: "OCR_ROTULO",
    uso,
  });

  return dados;
}
