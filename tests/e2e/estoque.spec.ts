import { expect, test } from "@playwright/test"
import { cadastrarPelaTela } from "./ajudantes"
import { PRODUTO_DE_PRODUCAO, semearProducao } from "./ajudantes-producao"

test("RF-801/802: lista saldos, gerencia item e registra contagem", async ({ page }) => {
  await cadastrarPelaTela(page)
  const headers = { Origin: new URL(page.url()).origin }
  const habilitar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(habilitar.ok(), await habilitar.text()).toBe(true)
  const insumo = await page.request.post("/api/v1/insumos", {
    headers, data: {
      nome: "Farinha do estoque", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "KG",
      embalagemQuantidade: 1, embalagemPrecoCentavos: 500, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
    },
  })
  expect(insumo.ok(), await insumo.text()).toBe(true)
  await page.goto("/estoque")
  await expect(page.getByRole("heading", { name: "Estoque", exact: true })).toBeVisible()
  await page.getByPlaceholder("Buscar pelo nome do insumo").fill("Farinha do estoque")
  await expect(page.getByText("Farinha do estoque", { exact: true }).first()).toBeVisible()
  await page.getByRole("button", { name: "Gerenciar", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Farinha do estoque" })).toBeVisible()
  await page.getByLabel("Estoque mínimo").fill("600")
  await page.getByRole("button", { name: "Salvar mínimo" }).click()
  await expect(page.getByText("Estoque mínimo atualizado.").first()).toBeVisible()
  await page.getByRole("button", { name: "Continuar para movimentação" }).click()
  await page.getByRole("combobox", { name: "Movimentação", exact: true }).click()
  await page.getByRole("option", { name: "Ajuste", exact: true }).click()
  await page.getByLabel("Novo saldo contado").fill("500")
  await page.getByLabel("Motivo").fill("Contagem inicial")
  await page.getByRole("button", { name: "Registrar movimentação" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirmar movimentação" }).click()
  await expect(page.getByText("Movimentação registrada.").first()).toBeVisible()
  await page.getByRole("tab", { name: "1. Item" }).click()
  await expect(page.getByRole("heading", { name: "500 g" })).toBeVisible()
  await expect(page.getByText("Abaixo do mínimo", { exact: true }).first()).toBeVisible()
  await page.getByRole("tab", { name: "3. Histórico" }).click()
  await expect(page.getByRole("cell", { name: "Contagem inicial" })).toBeVisible()
})

test("RF-804: registra uma compra pela tela e atualiza o estoque", async ({ page }) => {
  await cadastrarPelaTela(page)
  const headers = { Origin: new URL(page.url()).origin }
  expect((await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })).ok()).toBe(true)
  const criado = await page.request.post("/api/v1/insumos", {
    headers, data: {
      nome: "Farinha de compra", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "KG",
      embalagemQuantidade: 1, embalagemPrecoCentavos: 500, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
    },
  })
  expect(criado.ok(), await criado.text()).toBe(true)
  await page.goto("/estoque")
  await page.getByRole("button", { name: "Compras registradas", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Compras registradas" })).toBeVisible()
  await page.getByRole("button", { name: "Nova compra", exact: true }).click()
  await page.getByRole("combobox", { name: "Insumo comprado", exact: true }).click()
  await page.getByRole("option", { name: "Farinha de compra", exact: true }).click()
  await page.getByRole("button", { name: "Adicionar insumo à compra" }).click()
  await page.getByLabel("Quantidade de Farinha de compra (g)").fill("1000")
  await page.getByLabel("Total de Farinha de compra (R$)").fill("8,00")
  await page.getByRole("switch", { name: "Atualizar custo de Farinha de compra" }).click()
  await page.getByRole("button", { name: "Lançar compra" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Registrar compra" }).click()
  await expect(page.getByText("Compra lançada. Confira o recebimento para dar entrada no estoque.")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Conferir recebimento" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Nova compra" })).toHaveCount(0)
  await page.getByRole("button", { name: "Preencher com os valores esperados" }).click()
  await page.getByRole("button", { name: "Confirmar recebimento", exact: true }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirmar recebimento" }).click()
  await expect(page.getByText(/Recebido: 1\.000 g/)).toBeVisible()
  await page.getByRole("button", { name: "Voltar às compras" }).click()
  await expect(page.getByRole("heading", { name: "Compras registradas" })).toBeVisible()
})

test("RF-805: registra saldo de produto pronto e consulta histórico", async ({ page }) => {
  const usuario = await cadastrarPelaTela(page)
  await semearProducao(usuario.email)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(ativar.ok()).toBe(true)
  await page.goto("/estoque")
  await page.getByRole("radio", { name: "Produtos prontos", exact: true }).click()
  await page.getByPlaceholder("Buscar pelo nome do produto").fill(PRODUTO_DE_PRODUCAO)
  await expect(page.getByText(PRODUTO_DE_PRODUCAO, { exact: true }).first()).toBeVisible()
  await page.getByRole("button", { name: "Gerenciar", exact: true }).click()
  await expect(page.getByRole("heading", { name: PRODUTO_DE_PRODUCAO })).toBeVisible()
  await expect(page.getByText("Sem controle", { exact: true }).first()).toBeVisible()
  await page.getByRole("button", { name: "Continuar para movimentação" }).click()
  await page.getByLabel("Quantidade movimentada").fill("8")
  await page.getByLabel("Motivo").fill("Contagem do congelador")
  await page.getByRole("button", { name: "Registrar movimentação" }).click()
  await expect(page.getByText("Movimentação registrada.").first()).toBeVisible()
  await page.getByRole("tab", { name: "1. Item" }).click()
  await expect(page.getByRole("heading", { name: "8 un" })).toBeVisible()
  await page.getByRole("tab", { name: "3. Histórico" }).click()
  await expect(page.getByRole("cell", { name: "Contagem do congelador" })).toBeVisible()
})
