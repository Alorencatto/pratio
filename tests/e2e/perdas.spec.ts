import { expect, test, type Page } from "@playwright/test"

import { cadastrarPelaTela } from "./ajudantes"
import { INSUMO_FARINHA, PRODUTO_DE_PRODUCAO } from "./ajudantes-producao"
import { prepararDono } from "./ajudantes-producao-ui"

async function habilitarEstoque(page: Page) {
  const headers = { Origin: new URL(page.url()).origin }
  const resposta = await page.request.put("/api/v1/negocio/modulos", {
    headers,
    data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(resposta.ok(), await resposta.text()).toBe(true)
  return headers
}

test("#200: registra perda com motivo padronizado no item do estoque", async ({ page }) => {
  await cadastrarPelaTela(page)
  const headers = await habilitarEstoque(page)
  const criado = await page.request.post("/api/v1/insumos", {
    headers,
    data: {
      nome: "Farinha perda", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "KG",
      embalagemQuantidade: 1, embalagemPrecoCentavos: 500, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
    },
  })
  expect(criado.ok(), await criado.text()).toBe(true)
  const { id: insumoId } = await criado.json() as { id: string }
  const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
    headers,
    data: { insumoId, tipo: "ENTRADA", quantidade: "10000", motivo: "Carga inicial" },
  })
  expect(entrada.status(), await entrada.text()).toBe(201)

  await page.goto("/estoque")
  await page.getByPlaceholder("Buscar pelo nome do insumo").fill("Farinha perda")
  await page.getByRole("button", { name: "Gerenciar", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Farinha perda" })).toBeVisible()
  await page.getByRole("button", { name: "Continuar para movimentação" }).click()
  await page.getByRole("combobox", { name: "Movimentação", exact: true }).click()
  await page.getByRole("option", { name: "Perda", exact: true }).click()
  await page.getByRole("combobox", { name: "Motivo da perda", exact: true }).click()
  await page.getByRole("option", { name: "Sobra do dia", exact: true }).click()
  await page.getByLabel("Quantidade movimentada").fill("2")
  await page.getByLabel("Detalhe (opcional)").fill("Sobrou da bancada")
  await page.getByRole("button", { name: "Registrar movimentação" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirmar movimentação" }).click()
  await expect(page.getByText("Movimentação registrada.").first()).toBeVisible()
  await page.getByRole("tab", { name: "3. Histórico" }).click()
  await expect(page.getByRole("cell", { name: "Sobrou da bancada" })).toBeVisible()

  const historico = await (await page.request.get(`/api/v1/estoque/movimentacoes?insumoId=${insumoId}`, { headers })).json() as {
    itens: { tipo: string; motivo: string; motivoPadrao: string | null; quantidade: string }[]
  }
  expect(historico.itens.find((item) => item.tipo === "PERDA")).toMatchObject({
    motivo: "Sobrou da bancada",
    motivoPadrao: "SOBRA_DIA",
    quantidade: "2000",
  })
  const lista = await (await page.request.get("/api/v1/estoque/insumos?busca=Farinha%20perda", { headers })).json() as {
    itens: { id: string; saldo: string }[]
  }
  expect(lista.itens.find((item) => item.id === insumoId)?.saldo).toBe("8000")
})

test("#200: atalho Registrar perda na seção Produzir do Hoje", async ({ page }) => {
  await prepararDono(page)
  const headers = await habilitarEstoque(page)
  const lista = await (await page.request.get(`/api/v1/estoque/insumos?busca=${encodeURIComponent(INSUMO_FARINHA)}`, { headers })).json() as {
    itens: { id: string }[]
  }
  const insumoId = lista.itens[0]!.id
  const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
    headers,
    data: { insumoId, tipo: "ENTRADA", quantidade: "1000", motivo: "Compra inicial" },
  })
  expect(entrada.status(), await entrada.text()).toBe(201)

  await page.goto("/hoje")
  await expect(page.getByRole("heading", { name: "Produzir" })).toBeVisible()
  await page.getByRole("button", { name: "Registrar perda", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Registrar perda" })).toBeVisible()
  await page.getByRole("combobox", { name: "Item", exact: true }).click()
  await page.getByRole("option", { name: INSUMO_FARINHA, exact: true }).click()
  await page.getByLabel("Quantidade (g)").fill("500")
  await page.getByRole("combobox", { name: "Motivo", exact: true }).click()
  await page.getByRole("option", { name: "Vencido", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar perda" }).click()
  await expect(page.getByRole("heading", { name: "Registrar perda" })).toHaveCount(0)

  const historico = await (await page.request.get(`/api/v1/estoque/movimentacoes?insumoId=${insumoId}`, { headers })).json() as {
    itens: { tipo: string; motivo: string; motivoPadrao: string | null; quantidade: string }[]
  }
  expect(historico.itens.find((item) => item.tipo === "PERDA")).toMatchObject({
    motivo: "Lote vencido",
    motivoPadrao: "VENCIDO",
    quantidade: "500",
  })
  const saldos = await (await page.request.get(`/api/v1/estoque/insumos?busca=${encodeURIComponent(INSUMO_FARINHA)}`, { headers })).json() as {
    itens: { id: string; saldo: string }[]
  }
  expect(saldos.itens.find((item) => item.id === insumoId)?.saldo).toBe("500")
})

test("#200: modo foco registra perda do produto em poucos toques", async ({ page }) => {
  await prepararDono(page)
  const headers = await habilitarEstoque(page)
  const lista = await (await page.request.get(`/api/v1/estoque/produtos?busca=${encodeURIComponent(PRODUTO_DE_PRODUCAO)}`, { headers })).json() as {
    itens: { id: string }[]
  }
  const produtoId = lista.itens[0]!.id
  const entrada = await page.request.post("/api/v1/estoque/produtos/movimentacoes", {
    headers,
    data: { produtoId, tipo: "ENTRADA", quantidade: "10", motivo: "Estoque inicial" },
  })
  expect(entrada.status(), await entrada.text()).toBe(201)

  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15", { headers })).json() as {
    itens: { dataEntrega: string }[]
  }
  const entrega = pedidos[0]!.dataEntrega
  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("link", { name: "Modo foco" }).first().click()
  await expect(page.getByRole("heading", { name: /Modo foco/ })).toBeVisible()
  await page.getByRole("button", { name: "Registrar perda", exact: true }).first().click()
  await expect(page.getByRole("heading", { name: "Registrar perda" })).toBeVisible()
  await page.getByLabel("Quantidade (un)").fill("2")
  await page.getByRole("button", { name: "Confirmar perda" }).click()
  await expect(page.getByRole("heading", { name: "Registrar perda" })).toHaveCount(0)

  const historico = await (await page.request.get(`/api/v1/estoque/produtos/movimentacoes?produtoId=${produtoId}`, { headers })).json() as {
    itens: { tipo: string; motivoPadrao: string | null; quantidade: string }[]
  }
  expect(historico.itens.find((item) => item.tipo === "PERDA")).toMatchObject({
    motivoPadrao: "ERRO_PREPARO",
    quantidade: "2",
  })
  const saldos = await (await page.request.get(`/api/v1/estoque/produtos?busca=${encodeURIComponent(PRODUTO_DE_PRODUCAO)}`, { headers })).json() as {
    itens: { id: string; saldo: string }[]
  }
  expect(saldos.itens.find((item) => item.id === produtoId)?.saldo).toBe("8")
})
