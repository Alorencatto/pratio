import { atualizacaoManualPermitida } from "@/lib/domain/coleta-mercado"
import { conflito } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"

import { executarColetaDeMercados } from "./coleta-mercados"

const CHAVE_MANUAL = "coleta-mercados-manual"

/** Disparo manual global: a coleta é compartilhada e só pode começar uma vez a cada 24 h. */
export async function solicitarAtualizacaoManualDeMercados() {
  const ultima = await prisma.rateLimitJanela.findFirst({
    where: { chave: CHAVE_MANUAL },
    orderBy: { createdAt: "desc" },
  })
  if (!atualizacaoManualPermitida(ultima?.createdAt ?? null)) {
    throw conflito("COLETA_RECENTE", "A coleta compartilhada só pode ser atualizada uma vez a cada 24 horas.")
  }
  await prisma.rateLimitJanela.create({ data: { chave: CHAVE_MANUAL } })
  return executarColetaDeMercados({ origem: "manual" })
}
