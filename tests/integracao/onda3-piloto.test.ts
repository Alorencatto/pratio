import { hashSync } from "bcryptjs"
import { beforeEach, describe, expect, it } from "vitest"

import { verificarImpersonacao } from "@/lib/auth/tokens"
import { rota } from "@/lib/http/rota"
import { prisma } from "@/lib/prisma"
import { ENTIDADE_EVENTO_PRODUTO, registrarEventoProduto } from "@/lib/services/eventos-produto"
import {
  aceitarConvitePiloto,
  alterarStatusDoTenant,
  criarTenantConvidado,
  encerrarImpersonacaoSuporte,
  iniciarImpersonacaoSuporte,
  listarAuditoriaDoTenant,
  registrarCobrancaPiloto,
} from "@/lib/services/plataforma/backoffice"
import { obterMetricasDeProdutoDaPlataforma } from "@/lib/services/plataforma/metricas"
import { verificarSaude } from "@/lib/services/plataforma/saude"
import { anonimizarCliente } from "@/lib/services/privacidade-cliente"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

async function criarSuperAdmin() {
  return prisma.user.create({
    data: {
      email: `admin-${Date.now()}@pratio.local`,
      nome: "Admin Pratio",
      passwordHash: hashSync("senha-admin-123", 4),
      emailVerifiedAt: new Date(),
      superAdmin: true,
    },
  })
}

describe("Onda 3 — pré-requisitos do piloto (#27, #28, #29, #30, #37)", () => {
  beforeEach(async () => {
    await limparBanco()
  })

  it("RF-010 (#27): fluxo completo convite -> CORTESIA -> aceite -> cobrança Pix manual -> impersonação auditada", async () => {
    const admin = await criarSuperAdmin()

    const convite = await criarTenantConvidado(
      {
        nomeNegocio: "Marmitas Piloto",
        tipoOperacao: "MARMITA_FIT",
        emailDono: "piloto@exemplo.com",
        planoCodigo: "pro",
        observacao: "Turma 1",
      },
      admin.id,
    )

    expect(convite.tenant.assinaturaStatus).toBe("CORTESIA")
    expect(convite.linkConvite).toContain("/convite?token=")

    // Token bruto não fica salvo no banco (somente hash).
    const conviteBanco = await prisma.convite.findUniqueOrThrow({ where: { id: convite.conviteId } })
    expect(conviteBanco.tokenHash).not.toBe(convite.tokenConvite)
    expect(conviteBanco.aceitoEm).toBeNull()

    // Aceite cria usuário dono, membership e sessão; reutilizar falha com 410.
    const aceito = await aceitarConvitePiloto({
      token: convite.tokenConvite,
      nome: "Marina Piloto",
      senha: "senha-piloto-123",
    })
    expect(aceito.tenant.id).toBe(convite.tenant.id)
    expect(aceito.tokens.acesso).toBeTruthy()
    await expect(
      aceitarConvitePiloto({ token: convite.tokenConvite, nome: "Outro", senha: "senha-piloto-123" }),
    ).rejects.toMatchObject({ status: 410 })

    // Alteração de status e registro manual de cobrança Pix.
    await alterarStatusDoTenant(
      convite.tenant.id,
      { statusTenant: "ATIVO", statusAssinatura: "ATIVA", motivo: "Convertido no piloto" },
      admin.id,
    )
    const cobranca = await registrarCobrancaPiloto(
      convite.tenant.id,
      { valorCentavos: 4900, dataPagamento: "2026-12-01", referencia: "PIX-PILOTO-001", observacao: "Mês 1" },
      admin.id,
    )
    expect(cobranca.valorCentavos).toBe(4900)

    // Impersonação auditada (início + verificação de token + encerramento).
    const contextoAdmin = {
      userId: admin.id,
      nome: admin.nome,
      email: admin.email,
      emailVerificado: true,
      sessaoId: "sessao-admin-1",
      superAdmin: true,
      tenantId: null,
      papel: null,
      modulos: [],
      impersonacao: null,
    }
    const imp = await iniciarImpersonacaoSuporte(convite.tenant.id, "Investigar erro no cardápio", contextoAdmin)
    const claims = await verificarImpersonacao(imp.token)
    expect(claims?.tid).toBe(convite.tenant.id)
    expect(claims?.sub).toBe(admin.id)

    await encerrarImpersonacaoSuporte({
      ...contextoAdmin,
      impersonacao: {
        atorOriginalId: admin.id,
        atorOriginalNome: admin.nome,
        tenantId: convite.tenant.id,
        tenantNome: convite.tenant.nome,
        motivo: "Investigar erro no cardápio",
        expiraEm: imp.expiraEm,
      },
    })

    const auditoria = await listarAuditoriaDoTenant(convite.tenant.id)
    const acoes = auditoria.eventos.map((e) => e.acao)
    expect(acoes).toEqual(
      expect.arrayContaining([
        "CRIAR_CONVITE_PILOTO",
        "ACEITAR_CONVITE_PILOTO",
        "ALTERAR_STATUS_PLATAFORMA",
        "REGISTRAR_PIX_MANUAL",
        "IMPERSONACAO_INICIAR",
        "IMPERSONACAO_ENCERRAR",
      ]),
    )
  })

  it("seção 17 (#37): registra eventos de produto idempotentes, isolados por tenant e sem PII", async () => {
    const a = await criarTenantDeTeste("Cozinha A")
    const b = await criarTenantDeTeste("Cozinha B")

    await registrarEventoProduto({
      tenantId: a.tenant.id,
      evento: "pedido_criado",
      entidadeId: "pedido:p1:criado",
      canal: "vitrine",
      metadados: { totalCentavos: 3500, email: "vaza@exemplo.com" },
    })
    // Reemissão com a mesma chave não duplica.
    await registrarEventoProduto({
      tenantId: a.tenant.id,
      evento: "pedido_criado",
      entidadeId: "pedido:p1:criado",
      canal: "vitrine",
    })

    const eventosA = await prismaDoTenant(a.tenant.id).auditLog.findMany({
      where: { entidade: ENTIDADE_EVENTO_PRODUTO },
    })
    const eventosB = await prismaDoTenant(b.tenant.id).auditLog.findMany({
      where: { entidade: ENTIDADE_EVENTO_PRODUTO },
    })
    expect(eventosA).toHaveLength(1)
    expect(eventosB).toHaveLength(0)
    expect(JSON.stringify(eventosA[0].depois)).not.toContain("vaza@exemplo.com")

    const metricas = await obterMetricasDeProdutoDaPlataforma()
    expect(metricas.totalTenants).toBe(2)
    expect(metricas.ativacao.ativados).toBe(1)
    expect(metricas.ativacao.percentual).toBe(50)
  })

  it("seção 16 (#30) + isolamento (#28): anonimiza cliente mantendo agregados financeiros e bloqueia outro tenant/papel", async () => {
    const a = await criarTenantDeTeste("Tenant A")
    const b = await criarTenantDeTeste("Tenant B")

    const cliente = await prismaDoTenant(a.tenant.id).cliente.create({
      data: { tenantId: a.tenant.id, nome: "João Silva", telefone: "+5511999990001", email: "joao@cli.com", aceitaMarketing: true },
    })
    await prismaDoTenant(a.tenant.id).clienteEndereco.create({
      data: { tenantId: a.tenant.id, clienteId: cliente.id, logradouro: "Rua A", bairro: "Centro", cidade: "SP", uf: "SP" },
    })
    const pedido = await prismaDoTenant(a.tenant.id).pedido.create({
      data: {
        tenantId: a.tenant.id,
        numero: 1,
        clienteId: cliente.id,
        dataEntrega: new Date("2026-12-05T00:00:00.000Z"),
        subtotalCentavos: 5000,
        totalCentavos: 5000,
        publicToken: `tok-${Date.now()}`,
        enderecoEntrega: { logradouro: "Rua A" },
      },
    })

    // Tenant B não alcança cliente do Tenant A; Atendente recebe 403.
    await expect(
      anonimizarCliente(b.tenant.id, { userId: b.user.id, papel: "DONO" }, cliente.id, "Solicitação do titular"),
    ).rejects.toMatchObject({ status: 404 })
    await expect(
      anonimizarCliente(a.tenant.id, { userId: a.user.id, papel: "ATENDENTE" }, cliente.id, "Solicitação do titular"),
    ).rejects.toMatchObject({ status: 403 })

    // Dono do Tenant A anonimiza mantendo o total do pedido.
    const res = await anonimizarCliente(a.tenant.id, { userId: a.user.id, papel: "DONO" }, cliente.id, "Pedido LGPD")
    expect(res.enderecosRemovidos).toBe(1)
    expect(res.pedidosAnonimizados).toBe(1)

    const clientePos = await prisma.cliente.findUniqueOrThrow({ where: { id: cliente.id } })
    expect(clientePos.nome).toContain("Cliente anonimizado")
    expect(clientePos.email).toBeNull()
    expect(clientePos.aceitaMarketing).toBe(false)
    expect(clientePos.ativo).toBe(false)

    const pedidoPos = await prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })
    expect(pedidoPos.totalCentavos).toBe(5000)
    expect(pedidoPos.enderecoEntrega).toBeNull()
  })

  it("observabilidade (#29) + segurança (#28): health reflete banco ok e rota não vaza stack em erro 500", async () => {
    const saude = await verificarSaude()
    expect(saude.status).toBe("ok")
    expect(saude.banco).toBe("ok")

    const handler = rota(async () => {
      throw new Error("segredo interno do banco: password=123")
    })
    const resposta = await handler(new Request("http://localhost:3000/api/teste"), { params: Promise.resolve({}) })
    expect(resposta.status).toBe(500)
    expect(resposta.headers.get("x-request-id")).toBeTruthy()
    const corpo = await resposta.json()
    expect(corpo).toEqual({ error: "Erro inesperado. Tente novamente.", code: "ERRO_INTERNO" })
  })
})
