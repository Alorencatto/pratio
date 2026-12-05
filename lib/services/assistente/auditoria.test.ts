import { beforeEach, expect, it, vi } from "vitest"

import type { ContextoAssistente } from "@/lib/auth/assistente"
import { esquemaEventoAuditoriaAssistente } from "@/lib/schemas/assistente"

import { registrarEventoDoAssistente } from "./auditoria"

const mocks = vi.hoisted(() => {
  const mensagemAssistente = { findFirst: vi.fn(), createMany: vi.fn() }
  const chamadaModeloAssistente = { createMany: vi.fn() }
  return {
    mensagemAssistente, chamadaModeloAssistente,
    prismaDoTenant: vi.fn(() => ({ mensagemAssistente, chamadaModeloAssistente })),
  }
})
vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant: mocks.prismaDoTenant }))

const contexto: ContextoAssistente = {
  tenantId: "tenant-do-vinculo", userId: "usuario-do-vinculo", vinculoId: "vinculo",
  canal: "TELEGRAM", usuarioCanal: "20", chatId: "20", papel: "DONO",
  nomeUsuario: "Ana", timezone: "America/Sao_Paulo",
}
const evento = esquemaEventoAuditoriaAssistente.parse({
  tipo: "CHAMADA_MODELO", execucaoId: "549", interacaoId: "mensagem", chamadaId: "chamada",
  provedor: "Vercel AI Gateway", modelo: "openai/gpt-4.1-mini", tokensEntrada: 10, tokensSaida: 5,
  tokensTotal: 15, latenciaMs: 500, custo: null, ocorreuEm: "2026-12-05T16:30:00.000Z",
  tenantId: "outro-tenant", userId: "outro-usuario",
})

beforeEach(() => vi.clearAllMocks())

it("atribui o consumo ao vínculo e grava a chamada com deduplicação", async () => {
  mocks.mensagemAssistente.findFirst.mockResolvedValue({ id: "interno" })
  await registrarEventoDoAssistente(contexto, evento)
  expect(mocks.prismaDoTenant).toHaveBeenCalledWith(contexto.tenantId)
  expect(mocks.mensagemAssistente.findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({
      tenantId: contexto.tenantId, userId: contexto.userId, vinculoId: contexto.vinculoId, chatId: contexto.chatId,
    }),
  }))
  expect(mocks.chamadaModeloAssistente.createMany).toHaveBeenCalledWith({
    skipDuplicates: true,
    data: expect.objectContaining({
      tenantId: contexto.tenantId, userId: contexto.userId, tokensTotal: 15, origemCusto: "INDISPONIVEL",
    }),
  })
})

it("recusa consumo sem mensagem de entrada no mesmo vínculo e chat", async () => {
  mocks.mensagemAssistente.findFirst.mockResolvedValue(null)
  await expect(registrarEventoDoAssistente(contexto, evento)).rejects.toMatchObject({ status: 404 })
  expect(mocks.chamadaModeloAssistente.createMany).not.toHaveBeenCalled()
})
