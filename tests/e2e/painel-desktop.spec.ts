import { expect, test, type Locator, type Page } from "@playwright/test"

import { cadastrarPelaTela, criarProdutoParaPedido } from "./ajudantes"

/**
 * ADR 0038: no desktop (1440×900) os formulários do painel mostram identificação, trabalho,
 * resumo e Salvar ao mesmo tempo, sem rolar a página.
 * O aviso de e-mail não confirmado aparece só no cadastro recém-feito; o produtor no dia a
 * dia já dispensou ou confirmou, então o teste tira esse banner antes de medir a viewport.
 */
test.describe("painel do produtor no desktop (ADR 0038)", () => {
  test.skip(({ isMobile }) => isMobile, "só no desktop")
  test.use({ viewport: { width: 1440, height: 900 } })

  async function dispensarAvisoDeEmail(page: Page) {
    const dispensar = page.getByRole("button", { name: "Dispensar aviso" })
    if (await dispensar.isVisible().catch(() => false)) await dispensar.click()
    await expect(dispensar).toHaveCount(0)
  }

  async function naTela(locator: Locator) {
    await expect(locator).toBeVisible()
    const caixa = await locator.boundingBox()
    expect(caixa, "elemento sem caixa").not.toBeNull()
    expect(caixa!.y).toBeGreaterThanOrEqual(0)
    expect(caixa!.y + caixa!.height).toBeLessThanOrEqual(900)
  }

  test("produto novo: identidade, composição, custo, sugerido, margem, praticado e Salvar visíveis juntos", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/produtos/novo")
    await dispensarAvisoDeEmail(page)
    await naTela(page.getByRole("textbox", { name: /^Nome/ }))
    await naTela(page.getByRole("button", { name: /^Insumo ou receita/ }))
    const resumo = page.getByRole("complementary", { name: "Custo e preço" })
    for (const texto of ["Custo por unidade", "Preço sugerido", "Margem real"]) {
      await naTela(resumo.getByText(texto, { exact: true }))
    }
    await naTela(resumo.getByRole("textbox", { name: "Preço praticado" }))
    await naTela(resumo.getByRole("button", { name: "Salvar produto" }))
  })

  test("produto: erro no envio aparece no topo e no campo, sem perder o que foi digitado", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/produtos/novo")
    await dispensarAvisoDeEmail(page)
    await page.getByRole("textbox", { name: /^Nome/ }).fill("B")
    await page.getByRole("button", { name: "Salvar produto" }).click()
    const resumo = page.getByRole("region", { name: "Corrija estes pontos para salvar" })
    await expect(resumo).toBeFocused()
    await expect(resumo.getByRole("link", { name: /Informe o nome do produto/ })).toBeVisible()
    await expect(page.getByRole("textbox", { name: /^Nome/ })).toHaveValue("B")
  })

  test("RF-203: catálogo de produtos usa tabela no desktop", async ({ page }) => {
    const usuario = await cadastrarPelaTela(page)
    const produto = await criarProdutoParaPedido(usuario.email)
    await page.goto("/produtos")
    await expect(page.getByRole("table").getByRole("link", { name: produto.nome })).toBeVisible()
  })

  test("receita nova e pedido novo mostram o resumo e a ação principal ao lado do trabalho", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await criarProdutoParaPedido(u.email)
    await page.goto("/receitas/nova")
    await dispensarAvisoDeEmail(page)
    await naTela(page.getByRole("button", { name: /^Insumo ou sub-receita/ }))
    await naTela(page.getByRole("complementary", { name: "Custo da receita" }).getByRole("button", { name: "Salvar receita" }))
    await page.goto("/pedidos/novo")
    await naTela(page.getByRole("button", { name: /^Produto/ }))
    const valores = page.getByRole("complementary", { name: "Valores do pedido" })
    await naTela(valores.getByText("Total", { exact: true }))
    await naTela(valores.getByRole("button", { name: "Criar pedido" }))
  })
})
