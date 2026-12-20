import { expect, test } from "@playwright/test"

import {
  INSUMO_CAIXA,
  MODO_PREPARO_COBERTURA,
  MODO_PREPARO_MASSA,
  PRODUTO_DE_PRODUCAO,
  RECEITA_COBERTURA,
  RECEITA_MASSA,
  TEMPO_PREPARO_COBERTURA,
  TEMPO_PREPARO_MASSA,
} from "./ajudantes-producao"
import { prepararDono } from "./ajudantes-producao-ui"

test("#194: ficha escalada no painel, no modo foco e folha impressa com insumos e opção de preparo", async ({ page }) => {
  await prepararDono(page)
  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as { itens: { dataEntrega: string }[] }
  const entrega = pedidos[0]?.dataEntrega

  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("button", { name: `Ver detalhes de ${PRODUTO_DE_PRODUCAO}` }).click()
  const painel = page.getByRole("dialog")
  await expect(painel.getByText("Insumos para 8 unidades")).toBeVisible()
  await expect(painel.getByText("2 kg", { exact: true })).toBeVisible()
  await expect(
    painel.getByRole("listitem").filter({ hasText: INSUMO_CAIXA }).getByText("8 un", { exact: true }),
  ).toBeVisible()
  await expect(painel.getByRole("heading", { name: RECEITA_MASSA, level: 4 })).toBeVisible()
  await expect(painel.getByText(`Tempo de preparo: ${TEMPO_PREPARO_MASSA} min`)).toBeVisible()
  await expect(painel.getByText(MODO_PREPARO_MASSA)).toBeVisible()
  await expect(painel.getByRole("heading", { name: RECEITA_COBERTURA, level: 4 })).toBeVisible()
  await expect(painel.getByText(`Tempo de preparo: ${TEMPO_PREPARO_COBERTURA} min`)).toBeVisible()
  await expect(painel.getByText(MODO_PREPARO_COBERTURA)).toBeVisible()
  await painel.getByRole("button", { name: "Fechar" }).click()

  await page.getByRole("link", { name: "Modo foco" }).first().click()
  await expect(page.getByRole("heading", { name: /Modo foco/ })).toBeVisible()
  await page.getByRole("button", { name: "Ficha técnica" }).first().click()
  const ficha = page.getByRole("dialog", { name: `Ficha técnica de ${PRODUTO_DE_PRODUCAO}` })
  await expect(ficha.getByText("Insumos para 8 unidades")).toBeVisible()
  await expect(ficha.getByText("2 kg", { exact: true })).toBeVisible()
  await expect(
    ficha.getByRole("listitem").filter({ hasText: INSUMO_CAIXA }).getByText("8 un", { exact: true }),
  ).toBeVisible()
  await expect(ficha.getByRole("heading", { name: RECEITA_MASSA, level: 4 })).toBeVisible()
  await expect(ficha.getByText(`Tempo de preparo: ${TEMPO_PREPARO_MASSA} min`)).toBeVisible()
  await expect(ficha.getByText(MODO_PREPARO_MASSA)).toBeVisible()
  await expect(ficha.getByRole("heading", { name: RECEITA_COBERTURA, level: 4 })).toBeVisible()
  await expect(ficha.getByText(`Tempo de preparo: ${TEMPO_PREPARO_COBERTURA} min`)).toBeVisible()
  await expect(ficha.getByText(MODO_PREPARO_COBERTURA)).toBeVisible()

  await page.goto(`/producao/imprimir?de=${entrega}&ate=${entrega}&incluirPendentes=false`)
  const insumosDaFolha = await page.getByText(/^Insumos:/).textContent()
  expect(insumosDaFolha).toContain("2 kg Farinha E2E")
  expect(insumosDaFolha).toContain("8 un Caixa E2E")
  await expect(page.getByText("Modo de preparo")).toHaveCount(0)
  await expect(page.getByText(MODO_PREPARO_MASSA)).toHaveCount(0)

  await page.getByRole("switch", { name: "Incluir preparo" }).click()
  await expect(page).toHaveURL(/incluirPreparo=true/)
  await expect(page.getByText("Modo de preparo")).toBeVisible()
  await expect(page.getByText(new RegExp(`${RECEITA_MASSA}.*${TEMPO_PREPARO_MASSA} min`))).toBeVisible()
  await expect(page.getByText(MODO_PREPARO_MASSA)).toBeVisible()
  await expect(page.getByText(new RegExp(`${RECEITA_COBERTURA}.*${TEMPO_PREPARO_COBERTURA} min`))).toBeVisible()
  await expect(page.getByText(MODO_PREPARO_COBERTURA)).toBeVisible()

  await page.emulateMedia({ media: "print" })
  await expect(page.getByText("Modo de preparo")).toBeVisible()
  await expect(page.getByRole("button", { name: "Imprimir" })).toBeHidden()
  await expect(page.getByRole("switch", { name: "Incluir preparo" })).toBeHidden()
  await page.emulateMedia({ media: "screen" })
})
