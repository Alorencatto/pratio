import { readFileSync } from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vitest"

import { aplicarTenant, MODELOS_COM_TENANT } from "./regras-de-tenant"

const schema = readFileSync(path.join(import.meta.dirname, "../../prisma/schema.prisma"), "utf8")

/** Models que têm `tenantId String` obrigatório no schema. */
function modelosComTenantNoSchema(): string[] {
  const nomes: string[] = []
  for (const m of schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
    if (/^\s+tenantId\s+String\s/m.test(m[2] ?? "")) nomes.push(m[1] ?? "")
  }
  return nomes.sort()
}

describe("MODELOS_COM_TENANT", () => {
  it("coincide exatamente com os models do schema que têm tenantId obrigatório", () => {
    // Model novo com tenantId fora da lista deixaria o isolamento furado: este teste impede.
    expect([...MODELOS_COM_TENANT].sort()).toEqual(modelosComTenantNoSchema())
  })
})

describe("aplicarTenant", () => {
  const T = "tenant-b"
  const leituras = ["findMany", "findFirst", "findUnique", "count", "aggregate", "groupBy", "update", "updateMany", "delete", "deleteMany"]

  it.each([...MODELOS_COM_TENANT].flatMap((m) => leituras.map((o) => [m, o] as const)))(
    "%s.%s recebe o filtro de tenant",
    (model, operation) => {
      const args = aplicarTenant(model, operation, { where: { id: "x" } }, T)
      expect(args.where).toEqual({ id: "x", tenantId: T })
    },
  )

  it("aplica o filtro mesmo sem where", () => {
    expect(aplicarTenant("Pedido", "findMany", undefined, T).where).toEqual({ tenantId: T })
  })

  it("preenche tenantId em create, createMany e upsert", () => {
    expect(aplicarTenant("Pedido", "create", { data: { numero: 1 } }, T).data).toEqual({ numero: 1, tenantId: T })
    expect(aplicarTenant("Pedido", "createMany", { data: [{ n: 1 }, { n: 2 }] }, T).data).toEqual([
      { n: 1, tenantId: T },
      { n: 2, tenantId: T },
    ])
    const upsert = aplicarTenant("Pedido", "upsert", { where: { id: "x" }, create: { n: 1 }, update: {} }, T)
    expect(upsert.where).toEqual({ id: "x", tenantId: T })
    expect(upsert.create).toEqual({ n: 1, tenantId: T })
  })

  it("rejeita tenantId divergente em where e em data", () => {
    expect(() => aplicarTenant("Pedido", "findMany", { where: { tenantId: "outro" } }, T)).toThrow(/divergente/)
    expect(() => aplicarTenant("Pedido", "create", { data: { tenantId: "outro" } }, T)).toThrow(/divergente/)
  })

  it("não deixa condições do chamador substituírem o filtro (OR fica ao lado do tenantId)", () => {
    const args = aplicarTenant("Pedido", "findMany", { where: { OR: [{ id: "a" }, { id: "b" }] } }, T)
    expect(args.where).toEqual({ OR: [{ id: "a" }, { id: "b" }], tenantId: T })
  })

  it("recusa operações desconhecidas em models com tenant", () => {
    expect(() => aplicarTenant("Pedido", "operacaoNova", {}, T)).toThrow(/sem regra de tenant/)
  })

  it("Tenant: escopo por id; sem create/delete", () => {
    expect(aplicarTenant("Tenant", "findUnique", { where: { slug: "x" } }, T).where).toEqual({ slug: "x", id: T })
    expect(() => aplicarTenant("Tenant", "delete", { where: { id: T } }, T)).toThrow(/não é permitida/)
    expect(() => aplicarTenant("Tenant", "create", { data: {} }, T)).toThrow(/não é permitida/)
  })

  it("User, Sessao, EventoWebhook e CredencialPlataforma são inacessíveis; referências globais só leitura", () => {
    for (const m of ["User", "Sessao", "EventoWebhook", "CredencialPlataforma"]) {
      expect(() => aplicarTenant(m, "findMany", {}, T)).toThrow(/não é acessível/)
    }
    expect(aplicarTenant("PlanoSaas", "findMany", { where: { ativo: true } }, T).where).toEqual({ ativo: true })
    expect(() => aplicarTenant("PlanoSaas", "create", { data: {} }, T)).toThrow(/não é acessível/)
    expect(aplicarTenant("ProdutoMercado", "findMany", { where: { comparavel: true } }, T).where).toEqual({ comparavel: true })
    expect(() => aplicarTenant("OfertaMercado", "create", { data: {} }, T)).toThrow(/não é acessível/)
  })
})
