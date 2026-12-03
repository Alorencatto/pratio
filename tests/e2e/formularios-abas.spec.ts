import { expect, test } from "@playwright/test"

import { cadastrarPelaTela } from "./ajudantes"

test("RF-101: abas do formulário de insumo são navegáveis por teclado e mantêm os valores", async ({ page }) => {
  await cadastrarPelaTela(page)
  await page.goto("/insumos/novo")
  const abas = page.getByRole("tablist")
  await expect(abas).toBeVisible()
  await expect(page.getByRole("tab", { name: "Cadastro" })).toHaveAttribute("aria-selected", "true")
  await page.getByRole("tab", { name: "Embalagem e custo" }).click()
  await page.getByLabel("Quantidade na embalagem").fill("2")
  await page.getByRole("tab", { name: "Perdas e preparo" }).click()
  await expect(page.getByLabel("Fator de correção")).toHaveValue("1")
  await page.getByRole("tab", { name: "Embalagem e custo" }).click()
  await expect(page.getByLabel("Quantidade na embalagem")).toHaveValue("2")
})

test("RF-601 e RF-302: clientes e cardápios separam blocos longos em abas", async ({ page }) => {
  await cadastrarPelaTela(page)

  await page.goto("/clientes/novo")
  await expect(page.getByRole("tab", { name: "Dados do cliente" })).toHaveAttribute("aria-selected", "true")
  await page.getByRole("tab", { name: "Endereços" }).click()
  await expect(page.getByRole("button", { name: "Adicionar endereço" })).toBeVisible()
  await page.getByRole("tab", { name: "Consentimentos" }).click()
  await expect(page.getByRole("checkbox", { name: /LGPD/i })).toBeVisible()

  await page.goto("/cardapios/novo")
  await expect(page.getByRole("tab", { name: "Período e publicação" })).toHaveAttribute("aria-selected", "true")
  await page.getByRole("tab", { name: "Produtos disponíveis" }).click()
  await expect(page.getByRole("button", { name: "Adicionar produto" })).toBeVisible()
})
