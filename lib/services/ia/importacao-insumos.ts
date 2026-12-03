import { prismaDoTenant } from "@/lib/tenant/prisma-tenant";
import { sanitizarEntradaIA } from "@/lib/domain/ia-guardrails";
import {
  RespostaImportacaoIASchema,
  type ItemImportacaoIA,
} from "@/lib/integrations/ia/contratos";
import { criarProvedorIA, type ProvedorIA } from "@/lib/integrations/ia/provedor";
import { exigirLimiteMensalIA, registrarUsoIA } from "@/lib/services/ia/uso-e-limites";

const LIMIAR_CONFIANCA = 0.75;

export interface PropostaImportacaoInsumo extends ItemImportacaoIA {
  selecionado: boolean;
  duplicataId: string | null;
  duplicataNome: string | null;
}

export function normalizarNomeInsumo(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function extrairPropostasImportacaoInsumos(
  tenantId: string,
  usuarioId: string,
  textoBruto: string,
  provedor: ProvedorIA = criarProvedorIA(),
): Promise<{ propostas: PropostaImportacaoInsumo[] }> {
  await exigirLimiteMensalIA(tenantId);

  const entradaSanitizada = sanitizarEntradaIA(textoBruto);

  const { dados, uso } = await provedor.gerarEstruturado({
    instrucaoSistema: [
      "Você extrai insumos alimentícios de listas de compras ou tabelas de preços.",
      "Retorne JSON no formato { itens: [{ nome, quantidadeEmbalagem, unidade, precoCentavos, categoria, confianca }] }.",
      "Não invente preços ou quantidades: use null quando ausente.",
      "confianca deve estar entre 0 e 1.",
    ].join(" "),
    entradaUsuario: entradaSanitizada,
    schema: RespostaImportacaoIASchema,
  });

  await registrarUsoIA({
    tenantId,
    usuarioId,
    funcionalidade: "IMPORTACAO_INSUMOS",
    uso,
  });

  const db = prismaDoTenant(tenantId);
  const existentes = await db.insumo.findMany({
    where: { tenantId, ativo: true },
    select: { id: true, nome: true },
  });

  const mapaExistentes = new Map<string, { id: string; nome: string }>();
  for (const insumo of existentes) {
    mapaExistentes.set(normalizarNomeInsumo(insumo.nome), insumo);
  }

  const propostas: PropostaImportacaoInsumo[] = dados.itens.map((item) => {
    const chave = normalizarNomeInsumo(item.nome);
    const duplicata = mapaExistentes.get(chave) ?? null;

    return {
      ...item,
      selecionado: item.confianca >= LIMIAR_CONFIANCA,
      duplicataId: duplicata?.id ?? null,
      duplicataNome: duplicata?.nome ?? null,
    };
  });

  return { propostas };
}
