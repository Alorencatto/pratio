import { expect, test, type Page } from "@playwright/test"
import { cadastrarPelaTela, criarProdutoParaPedido } from "./ajudantes"

async function criarPedidoPelaTela(page: Page) {
  const usuario = await cadastrarPelaTela(page)
  const produto = await criarProdutoParaPedido(usuario.email)
  await page.goto("/pedidos/novo")
  const nomeCliente = `Cliente ${usuario.id}`
  const telefone = `(11) 9${Date.now().toString().slice(-8)}`
  await page.getByLabel("Nome do novo cliente").fill(nomeCliente)
  await page.getByLabel("Telefone com DDD").fill(telefone)
  await page.getByRole("button", { name: "Cadastrar cliente" }).click()
  await expect(page.getByText(new RegExp(`Selecionado: ${nomeCliente}`))).toBeVisible()
  await page.getByRole("button", { name: "Adicionar" }).click()
  await page.getByRole("button", { name: "Criar pedido" }).last().click()
  await expect(page).toHaveURL(/\/pedidos$/)
  await expect(page.getByRole("link", { name: /#1/ })).toBeVisible()
  await page.getByRole("link", { name: /#1/ }).click()
  await expect(page).toHaveURL(/\/pedidos\/[^/]+$/)
  return { usuario, produto, nomeCliente }
}

test.describe("RF-401 a RF-406, RF-408 a RF-412 pedidos", () => {
  test("cria, avança status, registra pagamentos, abre WhatsApp e baixa recibo", async ({ page }) => {
    const { nomeCliente } = await criarPedidoPelaTela(page)
    await expect(page.getByText(`Cliente: ${nomeCliente}`)).toBeVisible()
    for (const proximo of ["confirmado", "em producao", "pronto", "entregue"]) {
      await page.getByRole("button", { name: `Avançar para ${proximo}` }).click()
      await expect(page.getByRole("button", { name: `Avançar para ${proximo}` })).toHaveCount(0)
    }
    await page.getByLabel("Valor do pagamento").fill("600")
    await page.getByRole("button", { name: "Registrar", exact: true }).click()
    await expect(page.getByText("PARCIAL").first()).toBeVisible()
    await page.getByLabel("Valor do pagamento").fill("600")
    await page.getByRole("button", { name: "Registrar", exact: true }).click()
    await expect(page.getByText("PAGO").first()).toBeVisible()

    const popup = page.waitForEvent("popup")
    await page.getByRole("button", { name: "Avisar no WhatsApp" }).click()
    await expect(await popup).toHaveURL(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//)
    expect(new URL((await popup).url()).searchParams.get("phone")).toMatch(/^55\d{10,13}$/)

    const pedidoId = page.url().split("/").at(-1)
    const recibo = await page.request.get(`/api/v1/pedidos/${pedidoId}/recibo`)
    expect(recibo.headers()["content-type"]).toContain("application/pdf")
    expect((await recibo.body()).subarray(0, 4).toString()).toBe("%PDF")
  })

  test("cancela com motivo e duplica com nova data", async ({ page }) => {
    await criarPedidoPelaTela(page)
    await page.getByLabel("Motivo do cancelamento").fill("Cliente desistiu")
    await page.getByRole("button", { name: "Cancelar pedido" }).click()
    await expect(page.getByText("Pedido cancelado")).toBeVisible()
    await page.getByRole("button", { name: "Abrir calendário" }).click()
    await page.getByRole("button", { name: "Próximo mês" }).click()
    await page.getByRole("grid", { name: "dezembro de 2026" }).getByRole("button", { name: /quarta-feira, 2 de dezembro de 2026/ }).click()
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Duplicar pedido" }).click()
    await expect(page).toHaveURL(/\/pedidos\/[^/]+$/)
    await expect(page.getByText("Pendente").first()).toBeVisible()
  })

  test("lista em kanban no mobile", async ({ page }) => {
    await criarPedidoPelaTela(page)
    await page.goto("/pedidos")
    await page.getByRole("button", { name: "Visão kanban" }).click()
    await expect(page.getByText("Pendente (1)")).toBeVisible()
    await expect(page.getByText(/#1 · Cliente/)).toBeVisible()
  })
})
