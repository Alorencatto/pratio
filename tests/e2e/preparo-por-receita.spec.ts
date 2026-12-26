import { expect, test } from "@playwright/test"

import { definirPapel, RECEITA_COBERTURA, RECEITA_MASSA } from "./ajudantes-producao"
import { prepararDono } from "./ajudantes-producao-ui"

test("#198: visão Por receita no dia, na semana, na folha e no modo foco", async ({ page }) => {
  const usuario = await prepararDono(page)
  const { itens: pedidos } = (await (await page.request.get("/api/v1/pedidos?limite=15")).json()) as {
    itens: { dataEntrega: string }[]
  }
  const entrega = pedidos[0]?.dataEntrega
  expect(entrega).toBeTruthy()

  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("radio", { name: "Por receita" }).click()
  await expect(page.getByText(RECEITA_MASSA).first()).toBeVisible()
  await expect(page.getByText(RECEITA_COBERTURA).first()).toBeVisible()
  await expect(page.getByText("8 fornadas").first()).toBeVisible()

  await page.goto("/producao")
  await page.getByRole("radio", { name: "Por receita" }).click()
  await expect(page.getByText(RECEITA_MASSA).first()).toBeVisible()
  await expect(page.getByText("8 fornadas").first()).toBeVisible()

  await page.goto(`/producao/imprimir?de=${entrega}&ate=${entrega}&incluirPendentes=false`)
  await expect(page.getByText("Preparo por receita")).toBeVisible()
  await expect(page.getByText(RECEITA_MASSA).first()).toBeVisible()
  await expect(page.getByText("8 fornadas").first()).toBeVisible()

  await page.goto(`/producao/foco?data=${entrega}&incluirPendentes=false`)
  await expect(page.getByText("Preparo do dia")).toBeVisible()
  await expect(page.getByText(RECEITA_COBERTURA).first()).toBeVisible()
  await expect(page.getByText("8 fornadas").first()).toBeVisible()

  await definirPapel(usuario.email, "COZINHA")
  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("radio", { name: "Por receita" }).click()
  await expect(page.getByText(RECEITA_MASSA).first()).toBeVisible()
  await expect(page.locator("body")).not.toContainText("R$")
  await expect(page.locator("body")).not.toContainText("Custo")
})
