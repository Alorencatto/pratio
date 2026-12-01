import { randomUUID } from "node:crypto"

import { expect, test } from "@playwright/test"
import { hashSync } from "bcryptjs"
import { Client } from "pg"

import { urlBancoDeTeste } from "../banco-de-teste"
import { cadastrarPelaTela, entrarPelaTela, SENHA } from "./ajudantes"

async function criarSuperAdminNoBanco() {
  const id = randomUUID().slice(0, 8)
  const email = `admin-e2e-${id}@pratio.local`
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    await client.query(
      `INSERT INTO users (id, email, nome, "passwordHash", "emailVerifiedAt", ativo, "superAdmin", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, NOW(), true, true, NOW(), NOW())`,
      [`adm${id}`, email, `Admin ${id}`, hashSync(SENHA, 4)],
    )
    return { email, senha: SENHA, nome: `Admin ${id}` }
  } finally {
    await client.end()
  }
}

test.describe("Onda 3 — pré-requisitos do piloto (#27, #28, #29, #30, #31, #37)", () => {
  test("health check, termos e privacidade/DPA públicos respondem com metas básicas", async ({ page, request }) => {
    const inicioHealth = Date.now()
    const health = await request.get("/api/health")
    expect(health.status()).toBe(200)
    expect(health.headers()["cache-control"]).toContain("no-store")
    const corpo = await health.json()
    expect(corpo.status).toBe("ok")
    expect(corpo.banco).toBe("ok")
    expect(Date.now() - inicioHealth).toBeLessThan(2000)

    await page.goto("/termos")
    await expect(page.getByRole("heading", { name: "Termos de Uso — Pratio" })).toBeVisible()
    await expect(page.getByText("Versão 2026-12-01")).toBeVisible()

    await page.goto("/privacidade")
    await expect(page.getByRole("heading", { name: /Política de Privacidade/ })).toBeVisible()
    await expect(page.getByRole("heading", { name: /DPA simples/ })).toBeVisible()
  })

  test("usuário comum não acessa backoffice nem métricas da plataforma (#27 / #28)", async ({ page }) => {
    await cadastrarPelaTela(page)

    const resTenants = await page.request.get("/api/v1/admin/tenants")
    expect(resTenants.status()).toBe(403)
    expect(resTenants.headers()["x-request-id"]).toBeTruthy()

    const resMetricas = await page.request.get("/api/v1/admin/metricas")
    expect(resMetricas.status()).toBe(403)

    await page.goto("/admin")
    await expect(page).toHaveURL(/\/hoje$/)
  })

  test("superAdmin convida negócio em CORTESIA, produtor aceita convite e suporte impersona com banner auditado (#27)", async ({
    page,
    browser,
  }) => {
    const admin = await criarSuperAdminNoBanco()
    const sufixo = randomUUID().slice(0, 6)
    const nomeNegocio = `Piloto ${sufixo}`
    const emailPiloto = `piloto-${sufixo}@teste.local`

    await page.goto("/login")
    await entrarPelaTela(page, admin.email, admin.senha)
    await page.goto("/admin")
    await expect(page.getByRole("heading", { name: "Backoffice da plataforma" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Métricas de produto (seção 17)" })).toBeVisible()

    // 1. Convidar produtor em cortesia pela UI.
    await page.getByRole("button", { name: "Convidar produtor (cortesia)" }).click()
    await page.getByLabel("Nome do negócio").fill(nomeNegocio)
    await page.getByLabel("E-mail do dono").fill(emailPiloto)
    await page.getByRole("button", { name: "Criar convite" }).click()

    const campoLink = page.getByLabel("Link de convite (válido por 7 dias)")
    await expect(campoLink).toBeVisible()
    const linkConvite = await campoLink.inputValue()
    expect(linkConvite).toContain("/convite?token=")
    await page.getByRole("button", { name: "Fechar" }).click()

    // 2. Produtor aceita o convite em contexto limpo e entra autenticado.
    const contextoProdutor = await browser.newContext()
    const paginaProdutor = await contextoProdutor.newPage()
    const caminhoRelativo = new URL(linkConvite).pathname + new URL(linkConvite).search
    await paginaProdutor.goto(caminhoRelativo)
    await paginaProdutor.getByLabel("Seu nome").fill(`Produtor ${sufixo}`)
    await paginaProdutor.getByLabel(/Crie sua senha/).fill(SENHA)
    await paginaProdutor.getByRole("button", { name: "Ativar conta e entrar" }).click()
    await expect(paginaProdutor).toHaveURL(/\/onboarding$/)
    await contextoProdutor.close()

    // 3. SuperAdmin inicia impersonação auditada com motivo obrigatório e encerra pelo banner.
    const linha = page.locator("tr", { hasText: nomeNegocio })
    await expect(linha).toBeVisible()
    await linha.getByRole("button", { name: "Operar" }).click()
    await page
      .getByRole("menuitem", { name: "Entrar como suporte" })
      .or(page.getByRole("button", { name: "Entrar como suporte" }))
      .click()
    await page.getByLabel(/Motivo do suporte/).fill("Verificar cadastro do piloto")
    await page.getByRole("button", { name: "Iniciar acesso auditado" }).click()

    await expect(page).toHaveURL(/\/hoje$/)
    await expect(page.getByText(`Modo suporte: acessando ${nomeNegocio}`)).toBeVisible()
    await page.getByRole("button", { name: "Encerrar suporte" }).click()
    await expect(page).toHaveURL(/\/admin$/)
  })
})
