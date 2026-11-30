import { expect, test } from "@playwright/test"
import { cadastrarPelaTela, confirmarEmailDeTeste, criarProdutoParaPedido } from "./ajudantes"

function proximaData() {
  const data = new Date()
  data.setDate(data.getDate() + 5)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`
}

test.describe("RF-301 a RF-305 e RF-307 vitrine e checkout", () => {
  test("publica cardápio, registra pedido público e acompanha por token", async ({ page }) => {
    const usuario = await cadastrarPelaTela(page)
    await confirmarEmailDeTeste(usuario.email)
    const produto = await criarProdutoParaPedido(usuario.email)
    const data = proximaData()
    const origem = new URL(page.url()).origin
    const criado = await page.request.post("/api/v1/cardapios", { headers: { Origin: origem }, data: { titulo: "Cardápio E2E", tipo: "DIA", dataInicio: data, dataFim: data, corteEm: null, mensagemTopo: "Feito hoje", itens: [{ produtoId: produto.id, data: null, precoCentavos: null, limiteQuantidade: 5 }] } })
    expect(criado.ok(), await criado.text()).toBe(true)
    const cardapio = await criado.json() as { id: string }
    expect((await page.request.post(`/api/v1/cardapios/${cardapio.id}/publicar`, { headers: { Origin: origem } })).ok()).toBe(true)

    const vitrine = await page.request.get(`/api/public/${produto.slug}`)
    expect(vitrine.ok()).toBe(true)
    await page.goto(`/${produto.slug}`)
    await page.getByLabel(`Quantidade de ${produto.nome}`).fill("2")
    await page.getByLabel(`Quantidade de ${produto.nome}`).press("Tab")
    await page.getByRole("button", { name: "Continuar para checkout" }).click()
    await expect(page).toHaveURL(new RegExp(`/${produto.slug}/checkout$`))
    await page.getByLabel("Nome").fill("Cliente da vitrine")
    await page.getByLabel("Telefone com DDD").fill("11912345678")
    await page.getByRole("checkbox", { name: /aceito o uso dos meus dados/i }).click()
    await page.getByRole("button", { name: "Confirmar pedido" }).click()
    await expect(page).toHaveURL(new RegExp(`/${produto.slug}/pedido/[^/]+$`))
    await expect(page.getByRole("heading", { name: "Acompanhe seu pedido" })).toBeVisible()
    await expect(page.getByText("PENDENTE", { exact: true })).toHaveCount(0)
    await expect(page.getByText("Pendente").first()).toBeVisible()
    await expect(page.getByText(/Pix manual pendente de confirmação/)).toBeVisible()
  })

  test("RF-302: no celular os cardápios aparecem como cards com Compartilhar", async ({
    page,
    isMobile,
    context,
  }) => {
    test.skip(!isMobile)
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    const usuario = await cadastrarPelaTela(page)
    await confirmarEmailDeTeste(usuario.email)
    const produto = await criarProdutoParaPedido(usuario.email)
    const data = proximaData()
    const origem = new URL(page.url()).origin
    const criado = await page.request.post("/api/v1/cardapios", {
      headers: { Origin: origem },
      data: {
        titulo: "Cardápio Mobile E2E",
        tipo: "DIA",
        dataInicio: data,
        dataFim: data,
        corteEm: null,
        mensagemTopo: null,
        itens: [{ produtoId: produto.id, data: null, precoCentavos: null, limiteQuantidade: 5 }],
      },
    })
    expect(criado.ok()).toBe(true)
    const cardapio = (await criado.json()) as { id: string }
    expect(
      (await page.request.post(`/api/v1/cardapios/${cardapio.id}/publicar`, { headers: { Origin: origem } })).ok(),
    ).toBe(true)

    await page.goto("/cardapios")
    await expect(page.getByRole("table")).toHaveCount(0)
    const cartao = page.getByRole("article").first()
    await cartao.getByRole("button", { name: "Compartilhar" }).click()
    await expect(page.getByText("Link copiado").first()).toBeVisible()
  })
})
