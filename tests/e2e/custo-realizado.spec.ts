import { expect, test } from "@playwright/test"

import { hojeNoFuso } from "../../lib/domain/datas"
import { definirPapel, PRODUTO_DE_PRODUCAO } from "./ajudantes-producao"
import { prepararDono } from "./ajudantes-producao-ui"

test("#205: dono vê margem realizada; cozinha não vê custo", async ({ page }, info) => {
  const usuario = await prepararDono(page)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers,
    data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: true },
  })
  expect(ativar.ok(), await ativar.text()).toBe(true)

  const { itens: estoque } = await (await page.request.get("/api/v1/estoque/insumos")).json() as {
    itens: { id: string; unidadeBase: string }[]
  }
  for (const item of estoque) {
    const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
      headers,
      data: { insumoId: item.id, tipo: "ENTRADA", quantidade: item.unidadeBase === "G" ? "5000" : "20", motivo: "Contagem inicial" },
    })
    expect(entrada.ok(), await entrada.text()).toBe(true)
  }

  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as {
    itens: { dataEntrega: string }[]
  }
  const entrega = pedidos[0]?.dataEntrega
  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("button", { name: "Gerar ordem de produção" }).click()
  await page.getByLabel(`Quantidade produzida de ${PRODUTO_DE_PRODUCAO}`).fill("2")
  await page.getByRole("button", { name: "Concluir produção", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar baixa e concluir" }).click()
  await expect(page.getByText("Concluída", { exact: true })).toBeVisible()

  const hoje = hojeNoFuso("America/Sao_Paulo")
  await page.goto(`/financeiro?de=${hoje}&ate=${entrega}`)
  await expect(page.getByRole("heading", { name: "Custo realizado das ordens" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Margem realizada por produto" })).toBeVisible()
  await expect(page.getByRole("cell", { name: PRODUTO_DE_PRODUCAO, exact: true }).first()).toBeVisible()

  await page.goto("/produtos")
  if (info.project.name === "mobile") {
    await expect(page.getByText(/Planejada:/)).toBeVisible()
    await expect(page.getByText(/Realizada:/)).toBeVisible()
  } else {
    await expect(page.getByRole("columnheader", { name: "Margem planejada" })).toBeVisible()
    await expect(page.getByRole("columnheader", { name: "Margem realizada" })).toBeVisible()
  }

  await definirPapel(usuario.email, "COZINHA")
  await page.goto("/produtos")
  if (info.project.name === "mobile") {
    await expect(page.getByText(/Custo:/)).toHaveCount(0)
    await expect(page.getByText(/Planejada:/)).toHaveCount(0)
    await expect(page.getByText(/Realizada:/)).toHaveCount(0)
  } else {
    await expect(page.getByRole("columnheader", { name: "Margem planejada" })).toHaveCount(0)
    await expect(page.getByRole("columnheader", { name: "Margem realizada" })).toHaveCount(0)
    await expect(page.getByRole("columnheader", { name: "Custo" })).toHaveCount(0)
  }
  await page.goto("/financeiro")
  await expect(page).not.toHaveURL(/\/financeiro/)
})
