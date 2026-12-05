import type { z } from "zod"

import type { ContextoAssistente } from "@/lib/auth/assistente"
import { textoAuditavel } from "@/lib/domain/auditoria-assistente"
import { naoEncontrado } from "@/lib/http/erros"
import type { esquemaEventoAuditoriaAssistente } from "@/lib/schemas/assistente"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function registrarEventoDoAssistente(
  contexto: ContextoAssistente,
  evento: z.output<typeof esquemaEventoAuditoriaAssistente>,
) {
  const db = prismaDoTenant(contexto.tenantId)
  const autor = { tenantId: contexto.tenantId, userId: contexto.userId, vinculoId: contexto.vinculoId }
  const canal = { canal: contexto.canal, chatId: contexto.chatId }

  if (evento.tipo === "ENTRADA") {
    await db.mensagemAssistente.createMany({
      skipDuplicates: true,
      data: {
        ...autor, ...canal, mensagemId: evento.mensagemId, interacaoId: evento.mensagemId,
        direcao: "ENTRADA", status: "RECEBIDA", ocorreuEm: evento.ocorreuEm,
        texto: textoAuditavel(evento.texto, evento.ocorreuEm),
      },
    })
    return { interacaoId: evento.mensagemId }
  }

  const interacao = await db.mensagemAssistente.findFirst({
    where: { ...autor, ...canal, direcao: "ENTRADA", interacaoId: evento.interacaoId },
    select: { id: true },
  })
  if (!interacao) throw naoEncontrado("Interação")

  if (evento.tipo === "SAIDA") {
    await db.mensagemAssistente.createMany({
      skipDuplicates: true,
      data: {
        ...autor, ...canal, mensagemId: evento.mensagemId, interacaoId: evento.interacaoId,
        direcao: "SAIDA", status: evento.status, ocorreuEm: evento.ocorreuEm,
        texto: textoAuditavel(evento.texto, evento.ocorreuEm),
      },
    })
  } else {
    await db.chamadaModeloAssistente.createMany({
      skipDuplicates: true,
      data: {
        ...autor, interacaoId: evento.interacaoId, execucaoId: evento.execucaoId,
        chamadaId: evento.chamadaId, provedor: evento.provedor, modelo: evento.modelo,
        tokensEntrada: evento.tokensEntrada, tokensSaida: evento.tokensSaida,
        tokensTotal: evento.tokensTotal, latenciaMs: evento.latenciaMs, ocorreuEm: evento.ocorreuEm,
        origemCusto: evento.custo?.origem ?? "INDISPONIVEL",
        moeda: evento.custo?.moeda, custoEmMicrounidades: evento.custo?.microunidades,
      },
    })
  }
  return { interacaoId: evento.interacaoId }
}
