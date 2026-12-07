import { centavosDeMicrounidades } from "@/lib/domain/creditos-assistente"
import { intervaloDoMesCivil } from "@/lib/domain/uso-do-plano"
import {
  ErroIA,
  type FuncionalidadeIA,
  type MetadadosUsoIA,
} from "@/lib/integrations/ia/contratos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const LIMITE_MENSAL_IA_CENTAVOS_PADRAO = 5000 // R$ 50,00/mês por tenant (painel + bot)

export interface RegistroUsoIAInput {
  tenantId: string
  usuarioId?: string | null
  funcionalidade: FuncionalidadeIA
  uso: MetadadosUsoIA
  aceita?: boolean
}

export async function verificarLimiteMensalIA(
  tenantId: string,
  limiteCentavos = LIMITE_MENSAL_IA_CENTAVOS_PADRAO,
): Promise<{ permitido: boolean; gastoCentavos: number; limiteCentavos: number }> {
  const db = prismaDoTenant(tenantId)
  const { timezone } = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: { timezone: true },
  })
  const mes = intervaloDoMesCivil(new Date(), timezone)

  const [registrosPainel, chamadasBot] = await Promise.all([
    db.auditLog.findMany({
      where: {
        acao: "IA_USO",
        entidade: "ia",
        createdAt: mes,
      },
      select: { depois: true },
    }),
    db.chamadaModeloAssistente.findMany({
      where: { ocorreuEm: mes },
      select: { custoEmMicrounidades: true },
    }),
  ])

  let gastoCentavos = 0
  for (const reg of registrosPainel) {
    const detalhes = reg.depois as Record<string, unknown> | null
    const custo = detalhes?.custoCentavos
    if (typeof custo === "number" && Number.isFinite(custo)) {
      gastoCentavos += custo
    }
  }
  for (const chamada of chamadasBot) {
    gastoCentavos += centavosDeMicrounidades(chamada.custoEmMicrounidades)
  }

  return {
    permitido: gastoCentavos < limiteCentavos,
    gastoCentavos,
    limiteCentavos,
  }
}

export async function exigirLimiteMensalIA(tenantId: string): Promise<void> {
  const { permitido } = await verificarLimiteMensalIA(tenantId)
  if (!permitido) {
    throw new ErroIA(
      "IA_LIMITE_ATINGIDO",
      "Limite mensal de uso de IA atingido para este negócio.",
    )
  }
}

export async function registrarUsoIA(input: RegistroUsoIAInput): Promise<void> {
  const db = prismaDoTenant(input.tenantId)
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
  })
}
