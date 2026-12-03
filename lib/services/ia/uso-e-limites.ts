import { prismaDoTenant } from "@/lib/tenant/prisma-tenant";
import {
  ErroIA,
  type FuncionalidadeIA,
  type MetadadosUsoIA,
} from "@/lib/integrations/ia/contratos";

export const LIMITE_MENSAL_IA_CENTAVOS_PADRAO = 5000; // R$ 50,00/mês por tenant

export interface RegistroUsoIAInput {
  tenantId: string;
  usuarioId?: string | null;
  funcionalidade: FuncionalidadeIA;
  uso: MetadadosUsoIA;
  aceita?: boolean;
}

export async function verificarLimiteMensalIA(
  tenantId: string,
  limiteCentavos = LIMITE_MENSAL_IA_CENTAVOS_PADRAO,
): Promise<{ permitido: boolean; gastoCentavos: number; limiteCentavos: number }> {
  const db = prismaDoTenant(tenantId);
  const inicioMes = new Date();
  inicioMes.setUTCDate(1);
  inicioMes.setUTCHours(0, 0, 0, 0);

  const registros = await db.auditLog.findMany({
    where: {
      tenantId,
      acao: "IA_USO",
      entidade: "ia",
      createdAt: { gte: inicioMes },
    },
    select: { depois: true },
  });

  let gastoCentavos = 0;
  for (const reg of registros) {
    const detalhes = reg.depois as Record<string, unknown> | null;
    const custo = detalhes?.custoCentavos;
    if (typeof custo === "number" && Number.isFinite(custo)) {
      gastoCentavos += custo;
    }
  }

  return {
    permitido: gastoCentavos < limiteCentavos,
    gastoCentavos,
    limiteCentavos,
  };
}

export async function exigirLimiteMensalIA(tenantId: string): Promise<void> {
  const { permitido } = await verificarLimiteMensalIA(tenantId);
  if (!permitido) {
    throw new ErroIA(
      "IA_LIMITE_ATINGIDO",
      "Limite mensal de uso de IA atingido para este negócio.",
    );
  }
}

export async function registrarUsoIA(input: RegistroUsoIAInput): Promise<void> {
  const db = prismaDoTenant(input.tenantId);
  await db.auditLog.create({
    data: {
      tenantId: input.tenantId,
      userId: input.usuarioId ?? null,
      acao: "IA_USO",
      entidade: "ia",
      entidadeId: input.funcionalidade,
      depois: {
        funcionalidade: input.funcionalidade,
        provedor: input.uso.provedor,
        modelo: input.uso.modelo,
        tokensEntrada: input.uso.tokensEntrada,
        tokensSaida: input.uso.tokensSaida,
        custoCentavos: input.uso.custoCentavos,
        latenciaMs: input.uso.latenciaMs,
        aceita: input.aceita ?? null,
      },
    },
  });
}
