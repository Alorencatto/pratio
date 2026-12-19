import { describe, expect, it, vi } from "vitest"

import type { ContextoAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { ErroDeNegocio } from "@/lib/http/erros"
import { esquemaQueryListaCompras } from "@/lib/schemas/assistente"
import { abrirListaExistente, gerarOuAbrirLista } from "@/lib/services/listas-compras"

import { consultarLista } from "./listas-compras"

vi.mock("@/lib/services/listas-compras", () => ({
  gerarOuAbrirLista: vi.fn(),
  abrirListaExistente: vi.fn(),
}))

const assistente: ContextoAssistente = {
  tenantId: "tenant-do-vinculo", userId: "usuario", papel: "COZINHA",
  canal: "TELEGRAM", usuarioCanal: "12", chatId: "12", vinculoId: "vinculo",
  nomeUsuario: "Ana", timezone: "America/Sao_Paulo",
}

describe("consulta de compras pelo assistente", () => {
  it("usa o tenant do vínculo e converte lista sem necessidade em resposta vazia", async () => {
    vi.mocked(gerarOuAbrirLista).mockRejectedValueOnce(new ErroDeNegocio(422, "SEM_NECESSIDADE", "Sem necessidade."))
    const de = hojeNoFuso(assistente.timezone)
    const ate = somarDias(de, 6)
    const query = esquemaQueryListaCompras.parse({ tenantId: "outro-tenant" })

    const resposta = await consultarLista(assistente, query)

    expect(gerarOuAbrirLista).toHaveBeenCalledWith(
      assistente.tenantId, assistente, { de, ate, incluirPendentes: false, novaVersao: false }, { canal: "ASSISTENTE" },
    )
    expect(resposta.dados).toMatchObject({ grupos: [], periodo: { de, ate } })
  })

  it.each(["0", "32", "texto", "2.5"])("rejeita horizonte %s", (dias) => {
    expect(esquemaQueryListaCompras.safeParse({ dias }).success).toBe(false)
  })

  it("no MCP só abre lista existente e não gera versão", async () => {
    vi.mocked(abrirListaExistente).mockResolvedValueOnce(null)
    const mcp = { ...assistente, canal: "MCP" as const, tokenId: "tok", vinculoId: "tok", chatId: "mcp:tok", usuarioCanal: "tok" }
    const resposta = await consultarLista(mcp, esquemaQueryListaCompras.parse({}))
    expect(abrirListaExistente).toHaveBeenCalled()
    expect(gerarOuAbrirLista).not.toHaveBeenCalled()
    expect(resposta.texto).toMatch(/painel/)
  })
})
