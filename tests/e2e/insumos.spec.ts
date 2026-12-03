import { expect, test, type Page } from "@playwright/test"

import { cadastrarPelaTela, garantirNavegacaoVisivel } from "./ajudantes"

async function irParaInsumos(page: Page) {
  await garantirNavegacaoVisivel(page)
  await page.getByRole("link", { name: "Insumos" }).click()
  await expect(page).toHaveURL(/\/insumos$/)
}

/** Preenche o formulário de cadastro. Preço em centavos, digitado como dígitos (ex.: "2500" = R$ 25,00). */
async function preencherInsumo(page: Page, nome: string, quantidade: string, precoDigitado: string) {
  await page.getByLabel("Nome do insumo").fill(nome)
  await page.getByRole("tab", { name: "Embalagem e custo" }).click()
  await page.getByLabel("Quantidade na embalagem").fill(quantidade)
  // NumberInput grava ao sair do campo (blur ou Enter).
  await page.getByLabel("Quantidade na embalagem").press("Tab")
  await page.getByLabel("Preço da embalagem").fill(precoDigitado)
}

test.describe("RF-101, RF-102 e RF-104 insumos", () => {
  test("cadastra um insumo, mostra o custo calculado e lista o insumo", async ({ page }) => {
    await cadastrarPelaTela(page)
    await irParaInsumos(page)
    await page.getByRole("link", { name: "Novo insumo" }).click()
    await expect(page).toHaveURL(/\/insumos\/novo$/)

    await preencherInsumo(page, "Farinha de trigo", "5", "2500")
    // R$ 25,00 por 5 kg = R$ 5,00 por kg (a unidade padrão da embalagem é kg).
    await expect(page.getByText(/Custo calculado: R\$\s?5,00 por kg/)).toBeVisible()

    await page.getByRole("button", { name: "Salvar insumo" }).click()
    await expect(page).toHaveURL(/\/insumos$/)
    await expect(page.getByText("Insumo cadastrado").first()).toBeVisible()
    await expect(page.getByRole("heading", { name: "Nenhum insumo cadastrado" })).toHaveCount(0)
    await expect(page.getByRole("link", { name: "Farinha de trigo" })).toBeVisible()
    await page.getByRole("textbox", { name: "Buscar insumo" }).fill("Farinha")
    await expect(page).toHaveURL(/busca=Farinha/)
    await page.reload()
    await expect(page.getByRole("link", { name: "Farinha de trigo" })).toBeVisible()
  })

  test("nome já usado no negócio mostra o aviso no campo e não cadastra", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/insumos/novo")
    await preencherInsumo(page, "Açúcar", "1", "500")
    await page.getByRole("button", { name: "Salvar insumo" }).click()
    await expect(page).toHaveURL(/\/insumos$/)

    await page.goto("/insumos/novo")
    await preencherInsumo(page, "Açúcar", "1", "500")
    await page.getByRole("button", { name: "Salvar insumo" }).click()
    await expect(page.getByText("Já existe um insumo com esse nome.").first()).toBeVisible()
    await expect(page).toHaveURL(/\/insumos\/novo$/)
  })
})

test.describe("RF-110 preços em lote", () => {
  test("atualiza o preço de um insumo e o novo valor aparece na lista", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/insumos/novo")
    await preencherInsumo(page, "Manteiga", "1", "3000")
    await page.getByRole("button", { name: "Salvar insumo" }).click()
    await expect(page).toHaveURL(/\/insumos$/)

    await page.getByRole("link", { name: "Preço rápido" }).click()
    await expect(page).toHaveURL(/\/insumos\/precos$/)
    await page.getByLabel("Novo preço de Manteiga").fill("3550")
    await expect(page.getByText("1 alterado(s)")).toBeVisible()

    const gravado = page.waitForResponse((r) => r.url().includes("/api/v1/insumos/precos") && r.request().method() === "PATCH")
    await page.getByRole("button", { name: "Salvar preços" }).click()
    expect((await gravado).ok()).toBe(true)

    await expect(page.getByRole("heading", { name: "Impacto da alteração" })).toBeVisible()
    await page.getByRole("button", { name: "Agora não" }).click()

    await expect(page).toHaveURL(/\/insumos$/)
    await expect(page.getByText("1 preço atualizado").first()).toBeVisible()
    await expect(page.getByText("R$\u00a035,50").first()).toBeVisible()
  })
})
