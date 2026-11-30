import { expect, test } from "@playwright/test"

import { cadastrarPelaTela } from "./ajudantes"

test.describe("Menu lateral colapsável", () => {
  test("recolhe para só ícones, expande de novo e lembra a preferência após recarregar", async ({ page, isMobile }) => {
    test.skip(isMobile, "No celular a navegação é gaveta e barra inferior.")
    await cadastrarPelaTela(page)
    await page.goto("/hoje")

    const alternar = () => page.getByRole("button", { name: /(Recolher|Expandir) a barra lateral/ })
    const rotulo = page.getByRole("link", { name: "Insumos" })
    await expect(rotulo).toBeVisible()
    const larguraAberta = (await page.getByRole("navigation", { name: "Navegação principal" }).boundingBox())!.width

    await alternar().click()
    await expect
      .poll(async () => (await page.getByRole("navigation", { name: "Navegação principal" }).boundingBox())!.width)
      .toBeLessThan(larguraAberta)

    await page.reload()
    await expect
      .poll(async () => (await page.getByRole("navigation", { name: "Navegação principal" }).boundingBox())!.width)
      .toBeLessThan(larguraAberta)

    await alternar().click()
    await expect
      .poll(async () => (await page.getByRole("navigation", { name: "Navegação principal" }).boundingBox())!.width)
      .toBeGreaterThanOrEqual(larguraAberta)
  })
})
