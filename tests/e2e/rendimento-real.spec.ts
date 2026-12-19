import { expect, test } from "@playwright/test"

import { cadastrarPelaTela } from "./ajudantes"

test("#204: registra o rendimento no modo foco e atualiza a ficha só com confirmação", async ({ page }) => {
  test.setTimeout(90_000)
  await cadastrarPelaTela(page)
  const headers = { Origin: new URL(page.url()).origin }

  const insumo = await page.request.post("/api/v1/insumos", {
    headers,
    data: {
      nome: "Farinha rendimento", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "G",
      embalagemQuantidade: 500, embalagemPrecoCentavos: 250, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
    },
  })
  expect(insumo.ok(), await insumo.text()).toBe(true)
  const { id: insumoId } = await insumo.json() as { id: string }

  const receita = await page.request.post("/api/v1/receitas", {
    headers,
    data: {
      nome: "Massa rendimento", rendimentoQtde: 10, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true,
      itens: [{ insumoId, subReceitaId: null, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }],
    },
  })
  expect(receita.ok(), await receita.text()).toBe(true)
  const { id: receitaId } = await receita.json() as { id: string }

  const produto = await page.request.post("/api/v1/produtos", {
    headers,
    data: {
      nome: "Pão rendimento", tipo: "OUTRO", categoriaId: null, rotuloUnidadeVenda: "un",
      precoVendaCentavos: 1000, ativo: true,
      itens: [{ receitaId, insumoId: null, quantidade: 1, unidade: "UN", ordem: 0 }],
    },
  })
  expect(produto.ok(), await produto.text()).toBe(true)

  await page.goto("/pedidos/novo")
  await page.getByLabel("Nome do novo cliente").fill("Cliente rendimento")
  await page.getByLabel("Telefone com DDD").fill("(11) 988887777")
  await page.getByRole("button", { name: "Cadastrar cliente" }).click()
  await expect(page.getByText(/Selecionado: Cliente rendimento/)).toBeVisible()
  await page.getByRole("tab", { name: "2. Produtos" }).click()
  await page.getByRole("button", { name: "Adicionar" }).click()
  await page.getByLabel("Quantidade de Pão rendimento").fill("10")
  await page.getByLabel("Quantidade de Pão rendimento").press("Tab")
  await page.getByRole("button", { name: "Criar pedido" }).last().click()
  await expect(page).toHaveURL(/\/pedidos$/)
  await page.getByRole("link", { name: /#1/ }).click()
  await page.getByRole("button", { name: "Confirmar pedido" }).click()
  await expect(page.getByRole("button", { name: "Confirmar pedido" })).toHaveCount(0)

  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as { itens: { dataEntrega: string }[] }
  const entrega = pedidos[0]?.dataEntrega
  await page.goto(`/producao/foco?data=${entrega}`)
  await expect(page.getByRole("heading", { name: "Rendeu quanto?" })).toBeVisible()
  await expect(page.getByText("Esperado: 10 un")).toBeVisible()
  await expect(page.getByText(/R\$/)).toHaveCount(0)
  const campo = page.getByLabel("Rendeu quanto? (un)")
  await campo.fill("9,2")
  await campo.press("Tab")
  const registro = page.waitForResponse((resposta) => resposta.url().includes("/api/v1/producao/rendimentos") && resposta.request().method() === "POST")
  await page.getByRole("button", { name: "Registrar rendimento" }).click()
  expect((await registro).ok()).toBe(true)

  await page.goto(`/receitas/${receitaId}?etapa=trabalho`)
  await expect(page.getByText(/Rende em média 9,2 un em vez de 10 un/)).toBeVisible()
  await page.getByRole("button", { name: "Atualizar ficha" }).click()
  const aplicar = page.waitForResponse((resposta) => resposta.url().includes(`/api/v1/receitas/${receitaId}/rendimento`) && resposta.request().method() === "POST")
  await page.getByRole("dialog").getByRole("button", { name: "Atualizar ficha" }).click()
  expect((await aplicar).ok()).toBe(true)
  await expect(page.getByLabel("Rendimento", { exact: true })).toHaveValue(/9[,.]2/)
})
