import { expect, test, type Page } from "@playwright/test"

import { cadastrarPelaTela } from "./ajudantes"

/** Abre uma seção de Configurações. No celular a seção fica atrás do menu: o botão "Voltar" leva ao menu. */
async function abrirSecao(page: Page, nome: string) {
  const celular = (page.viewportSize()?.width ?? 1280) <= 768
  if (celular) await page.getByRole("button", { name: "Voltar" }).click()
  await page.getByText(nome, { exact: true }).first().click()
}

test.describe("RF-003 onboarding", () => {
  test("o painel leva ao onboarding, que grava o tipo e abre o Hoje sem o aviso", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await expect(page.getByText("Falta pouco para o seu negócio ficar pronto")).toBeVisible()

    await page.getByRole("link", { name: "Continuar configuração" }).click()
    await expect(page).toHaveURL(/\/onboarding$/)
    await expect(page.getByRole("heading", { name: "Configure seu negócio", level: 1 })).toBeVisible()

    await page.getByLabel("Endereço da sua vitrine").fill(`vitrine-${u.id}`)
    await expect(page.getByText("Endereço disponível.").first()).toBeVisible()
    await page.getByText("Doceria", { exact: true }).click()
    await page.getByRole("button", { name: "Continuar" }).click()

    await expect(page).toHaveURL(/\/onboarding$/)
    await expect(page.getByText("Seu negócio está criado")).toBeVisible()
    await expect(page.getByText("0 de 4 concluídos")).toBeVisible()
    await expect(page.getByRole("button", { name: "Concluir configuração" })).toBeVisible()
    await page.getByRole("button", { name: "Concluir configuração" }).click()
    await expect(page).toHaveURL(/\/hoje$/)
    await expect(page.getByText("Falta pouco para o seu negócio ficar pronto")).toHaveCount(0)
  })

  test("endereço já usado mostra o aviso no campo e não avança", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/onboarding")
    await page.getByLabel("Endereço da sua vitrine").fill("hoje")
    await expect(page.getByText("Esse endereço é reservado pelo sistema.").first()).toBeVisible()
    await page.getByRole("button", { name: "Continuar" }).click()
    await expect(page.getByRole("button", { name: "Concluir configuração" })).toHaveCount(0)
    await expect(page.getByLabel("Endereço da sua vitrine")).toBeVisible()
  })
})

test.describe("RF-004 e RF-005 configurações", () => {
  test("salva a configuração e os módulos, e recarrega com os mesmos valores", async ({ page }) => {
    await cadastrarPelaTela(page)
    // No celular a navegação fica em um menu; no desktop o link já está na lateral. O clique espera o elemento aparecer.
    const celular = (page.viewportSize()?.width ?? 1280) <= 768
    if (celular) await page.getByRole("button", { name: /navega/i }).first().click()
    await page.getByRole("link", { name: "Configurações" }).click()
    await expect(page).toHaveURL(/\/configuracoes$/)

    await abrirSecao(page, "Negócio")
    await page.getByLabel("Sobre o negócio").fill("Bolos e tortas sob encomenda.")
    await page.getByLabel("Telefone").fill("(11) 3333-4444")
    await page.getByRole("button", { name: "Salvar alterações" }).click()
    await expect(page.getByText("Alterações salvas").first()).toBeVisible()

    await abrirSecao(page, "Módulos")
    await page.getByRole("switch", { name: "Estoque" }).click()
    // Espera a gravação dos módulos (o toast da gravação anterior ainda pode estar na tela).
    const gravado = page.waitForResponse((r) => r.url().includes("/api/v1/negocio/modulos") && r.request().method() === "PUT")
    await page.getByRole("button", { name: "Salvar alterações" }).click()
    expect((await gravado).ok()).toBe(true)

    await page.reload()
    await abrirSecao(page, "Negócio")
    await expect(page.getByLabel("Sobre o negócio")).toHaveValue("Bolos e tortas sob encomenda.")
    await expect(page.getByLabel("Telefone")).toHaveValue("(11) 3333-4444")

    await abrirSecao(page, "Módulos")
    await expect(page.getByRole("switch", { name: "Estoque" })).toBeChecked()
  })

  test("cor sem contraste mostra o erro na seção Marca e não salva", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/configuracoes")
    await abrirSecao(page, "Marca")
    await page.getByLabel("Cor da marca").fill("#F0F0F0")
    await page.getByRole("button", { name: "Salvar alterações" }).click()
    await expect(page.getByText("Essa cor tem pouco contraste", { exact: false }).first()).toBeVisible()
    await expect(page.getByText("Alterações salvas")).toHaveCount(0)
  })
})
