import { expect, test } from "@playwright/test"

import { cadastrarPelaTela, criarProdutoParaPedido } from "./ajudantes"

test.describe("ergonomia mobile (seção 21)", () => {
  test.skip(({ isMobile }) => !isMobile, "só no Pixel 7")

  test("alvos clicáveis têm pelo menos 44 px nas telas operacionais", async ({ page }) => {
    const u = await cadastrarPelaTela(page)
    await criarProdutoParaPedido(u.email)

    // Cria um pedido para incluir também o detalhe na verificação de alvos >= 44 px.
    await page.goto("/pedidos/novo")
    await page.getByLabel("Nome do novo cliente").fill(`Cliente ${u.id}`)
    await page.getByLabel("Telefone com DDD").fill(`(11) 9${Date.now().toString().slice(-8)}`)
    await page.getByRole("button", { name: "Cadastrar cliente" }).click()
    await expect(page.getByText(new RegExp(`Selecionado: Cliente ${u.id}`))).toBeVisible()
    await page.getByRole("button", { name: "Adicionar" }).click()
    await page.getByRole("button", { name: "Criar pedido" }).last().click()
    await expect(page).toHaveURL(/\/pedidos$/)
    await page.getByRole("link", { name: /#1/ }).click()
    await expect(page).toHaveURL(/\/pedidos\/[^/]+$/)
    const rotaDetalhe = new URL(page.url()).pathname

    for (const rota of ["/hoje", "/producao", "/pedidos", "/pedidos/novo", rotaDetalhe, "/cardapios", "/insumos", "/receitas", "/produtos", "/clientes"]) {
      await page.goto(rota)
      await page.waitForLoadState("networkidle")
      const pequenos = await page
        .locator("button:visible, a:visible, [role=tab]:visible, input:visible")
        .evaluateAll((els) =>
          els
            .map((e) => ({
              nome:
                e.getAttribute("aria-label") ||
                e.textContent?.trim().slice(0, 30) ||
                `${e.tagName.toLowerCase()}[type=${e.getAttribute("type") ?? ""}]`,
              r: e.getBoundingClientRect(),
            }))
            .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
            .map(({ nome, r }) => `${nome} ${Math.round(r.width)}x${Math.round(r.height)}`),
        )
      expect(pequenos, `alvos pequenos em ${rota}`).toEqual([])
    }
  })

  test("corpo do texto tem 16 px no celular", async ({ page }) => {
    await cadastrarPelaTela(page)
    const tamanho = await page.evaluate(() => getComputedStyle(document.body).fontSize)
    expect(tamanho).toBe("16px")
  })

  test("barra inferior leva a Hoje, Pedidos e Cardápios, e o + abre novo pedido", async ({ page }) => {
    await cadastrarPelaTela(page)
    const barra = page.getByRole("navigation", { name: "Atalhos" })
    await barra.getByRole("link", { name: "Pedidos" }).click()
    await expect(page).toHaveURL(/\/pedidos$/)
    await expect(barra.getByRole("link", { name: "Pedidos" })).toHaveAttribute("aria-current", "page")
    await page.getByRole("complementary", { name: "Ação rápida" }).getByRole("link", { name: "Novo pedido" }).click()
    await expect(page).toHaveURL(/\/pedidos\/novo$/)
  })

  test("rota inexistente mostra página amigável com caminho de volta", async ({ page }) => {
    await page.goto("/nao-existe-mesmo")
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Voltar para o início" })).toBeVisible()
  })

  // ADR 0038: no celular o formulário do painel é uma coluna, na ordem da tarefa, com custo e preço no fluxo (sem rodapé fixo).
  test("formulário de produto ocupa a largura toda no celular e mostra custo e preço no fluxo", async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto("/produtos/novo")
    const resumo = page.getByRole("complementary", { name: "Custo e preço" })
    await expect(resumo).toBeAttached()
    await expect(resumo.getByRole("button", { name: "Salvar produto" })).toBeAttached()
    const nome = page.getByLabel("Nome")
    await expect(nome).toBeVisible()
    const caixa = await nome.boundingBox()
    expect(caixa!.width).toBeGreaterThan(300)
  })
})
