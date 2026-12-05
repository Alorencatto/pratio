import { limiteDeRetencaoDoTexto } from "@/lib/domain/auditoria-assistente"
import { prisma } from "@/lib/prisma"

/** Rotina de retenção que abrange todos os tenants e mantém os metadados. */
export async function expurgarTextoDoAssistente() {
  const expurgo = await prisma.mensagemAssistente.updateMany({
    where: { ocorreuEm: { lte: limiteDeRetencaoDoTexto() }, texto: { not: null } },
    data: { texto: null },
  })
  return { mensagensExpurgadas: expurgo.count }
}
