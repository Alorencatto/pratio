import { expect, test } from "@playwright/test"
import { cadastrarPelaTela, criarProdutoParaPedido } from "./ajudantes"

function proximaData() {
  const data = new Date()
  data.setDate(data.getDate() + 5)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`
}

test.describe("RF-301 a RF-305 e RF-307 vitrine e checkout", () => {
  test("publica cardápio, registra pedido público e acompanha por token", async ({ page }) => {
    const usuario = await cadastrarPelaTela(page)
    const produto = await criarProdutoParaPedido(usuario.email)
    const data = proximaData()
    const criado = await page.request.post("/api/v1/cardapios", { data: { titulo: "Cardápio E2E", tipo: "DIA", dataInicio: data, dataFim: data, corteEm: null, mensagemTopo: "Feito hoje", itens: [{ produtoId: produto.id, data: null, precoCentavos: null, limiteQuantidade: 5 }] } })
    expect(criado.ok()).toBe(true)
    const cardapio = await criado.json() as { id: string }
    expect((await page.request.post(`/api/v1/cardapios/${cardapio.id}/publicar`)).ok()).toBe(true)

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
    await expect(page.getByText("Pix manual pendente de confirmação")).toBeVisible()
  })
})
