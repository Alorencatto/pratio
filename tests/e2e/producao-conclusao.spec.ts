import { expect, test } from "@playwright/test"

import { INSUMO_FARINHA, PRODUTO_DE_PRODUCAO } from "./ajudantes-producao"
import { prepararDono } from "./ajudantes-producao-ui"

test("#195: conclui o dia com lote sugerido e gera as etiquetas do dia", async ({ page }) => {
  await prepararDono(page)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(ativar.ok()).toBe(true)
  const { itens: produtos } = await (await page.request.get("/api/v1/estoque/produtos")).json() as { itens: { id: string; nome: string }[] }
  const produto = produtos.find((item) => item.nome === PRODUTO_DE_PRODUCAO)
  expect(produto).toBeTruthy()
  const controlar = await page.request.patch("/api/v1/estoque/produtos", {
    headers, data: { produtoId: produto!.id, minimo: "0" },
  })
  expect(controlar.ok(), await controlar.text()).toBe(true)
  const { itens: estoque } = await (await page.request.get("/api/v1/estoque/insumos")).json() as { itens: { id: string; unidadeBase: string }[] }
  for (const item of estoque) {
    const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
      headers, data: { insumoId: item.id, tipo: "ENTRADA", quantidade: item.unidadeBase === "G" ? "2500" : "10", motivo: "Contagem inicial" },
    })
    expect(entrada.ok(), await entrada.text()).toBe(true)
  }
  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as { itens: { dataEntrega: string }[] }
  const entrega = pedidos[0]?.dataEntrega
  const codigoSugerido = `OP-${entrega!.replaceAll("-", "")}-1`

  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("button", { name: "Gerar ordem de produção" }).click()
  await page.getByLabel(`Quantidade produzida de ${PRODUTO_DE_PRODUCAO}`).fill("2")
  await page.getByRole("button", { name: "Concluir produção", exact: true }).click()
  await expect(page.getByLabel(`Código do lote de ${PRODUTO_DE_PRODUCAO}`)).toHaveValue(codigoSugerido)
  await page.getByRole("button", { name: "Confirmar baixa e concluir" }).click()

  await expect(page.getByRole("dialog").getByRole("heading", { name: "Etiquetas do dia" })).toBeVisible()
  await expect(page.getByText(`${PRODUTO_DE_PRODUCAO} · lote ${codigoSugerido}`)).toBeVisible()
  await expect(page.getByLabel(`Quantidade de etiquetas de ${PRODUTO_DE_PRODUCAO}`)).toHaveValue("2")
  await page.route("**/etiqueta-pdf**", (rota) => rota.fulfill({ status: 200, contentType: "application/pdf", body: "%PDF-1.4 teste" }))
  const popup = page.waitForEvent("popup")
  await page.getByRole("button", { name: `Gerar PDF de ${PRODUTO_DE_PRODUCAO}` }).click()
  const aba = await popup
  expect(aba.url()).toContain(`/api/v1/produtos/${produto!.id}/etiqueta-pdf?`)
  expect(aba.url()).toContain("formato=termica")
  expect(aba.url()).toContain("quantidade=2")
  await aba.close()
})

test("#196: falta de saldo oferece registrar divergência e mostra o ajuste no Hoje", async ({ page }) => {
  await prepararDono(page)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(ativar.ok()).toBe(true)
  const { itens: estoque } = await (await page.request.get("/api/v1/estoque/insumos")).json() as { itens: { id: string; unidadeBase: string }[] }
  for (const item of estoque) {
    const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
      headers, data: { insumoId: item.id, tipo: "ENTRADA", quantidade: item.unidadeBase === "G" ? "100" : "1", motivo: "Contagem inicial" },
    })
    expect(entrada.ok(), await entrada.text()).toBe(true)
  }
  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as { itens: { dataEntrega: string }[] }
  const entrega = pedidos[0]?.dataEntrega

  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("button", { name: "Gerar ordem de produção" }).click()
  await page.getByLabel(`Quantidade produzida de ${PRODUTO_DE_PRODUCAO}`).fill("2")
  await page.getByRole("button", { name: "Concluir produção", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar baixa e concluir" }).click()
  await expect(page.getByRole("heading", { name: "Estoque insuficiente para concluir" })).toBeVisible()
  await expect(page.getByText(INSUMO_FARINHA).first()).toBeVisible()
  await page.getByRole("button", { name: "Dar baixa do saldo e registrar divergência" }).click()
  await expect(page.getByText("Concluída", { exact: true })).toBeVisible()

  await page.goto("/hoje")
  await expect(page.getByText("Divergência").first()).toBeVisible()
  await expect(page.getByText(INSUMO_FARINHA).first()).toBeVisible()
  await expect(page.getByText(/Saldo não registrado na produção/).first()).toBeVisible()
})
