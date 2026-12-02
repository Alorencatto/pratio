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
    for (const acao of ["Confirmar pedido", "Iniciar produção", "Marcar como pronto", "Marcar como entregue"]) {
      await page.getByRole("button", { name: acao }).click()
      await expect(page.getByRole("button", { name: acao })).toHaveCount(0)
    }
    const abrirPagamento = page.getByRole("button", { name: "Registrar pagamento" })
    if ((await abrirPagamento.getAttribute("aria-expanded")) === "false") {
      await abrirPagamento.click()
    }
    await page.getByLabel("Valor do pagamento").fill("600")
    await page.getByRole("button", { name: "Registrar", exact: true }).click()
    await expect(page.getByText("Pago em parte").first()).toBeVisible()
    await page.getByLabel("Valor do pagamento").fill("600")
    await page.getByRole("button", { name: "Registrar", exact: true }).click()
    await expect(page.getByText("Pagamento: Pago").first()).toBeVisible()

    const popup = page.waitForEvent("popup")
    await page.getByRole("button", { name: "Avisar no WhatsApp" }).click()
    await expect(await popup).toHaveURL(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//)
    expect(new URL((await popup).url()).searchParams.get("phone")).toMatch(/^55\d{10,13}$/)

    const pedidoId = page.url().split("/").at(-1)
    const recibo = await page.request.get(`/api/v1/pedidos/${pedidoId}/recibo`)
    expect(recibo.headers()["content-type"]).toContain("application/pdf")
    expect((await recibo.body()).subarray(0, 4).toString()).toBe("%PDF")
  })

  test("cancela com confirmação e motivo e duplica com nova data (RF-408)", async ({ page }) => {
    await criarPedidoPelaTela(page)
    await expect(page.getByRole("button", { name: /Avançar para cancelado/i })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Confirmar pedido" })).toBeVisible()
    await page.getByRole("button", { name: "Cancelar pedido" }).click()
    const dialogo = page.getByRole("dialog")
    await expect(dialogo.getByRole("heading", { name: /Cancelar o pedido #/ })).toBeVisible()
    await dialogo.getByLabel("Motivo do cancelamento").fill("Cliente desistiu")
    await dialogo.getByRole("button", { name: "Sim, cancelar" }).click()
    await expect(page.getByText("Pedido cancelado")).toBeVisible()
    await page.getByRole("button", { name: "Duplicar pedido" }).first().click()
    await page.getByRole("button", { name: "Abrir calendário" }).click()
    await page.getByRole("button", { name: "Próximo mês" }).click()
    // Dia 15 do mês seguinte (a grade pode mostrar meses vizinhos no celular).
    const proximo = new Date()
    proximo.setDate(1)
    proximo.setMonth(proximo.getMonth() + 1)
    const meses = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"]
    const mes = meses[proximo.getMonth()]
    const ano = proximo.getFullYear()
    await page.getByRole("grid", { name: `${mes} de ${ano}` }).getByRole("button", { name: new RegExp(`\\b15 de ${mes}`) }).click()
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Duplicar pedido" }).last().click()
    await expect(page).toHaveURL(/\/pedidos\/[^/]+$/)
    await expect(page.getByText("Pendente").first()).toBeVisible()
  })

  test("detalhe no celular: ação principal fixa no rodapé e pagamento recolhido (RF-402, RF-404)", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile)
    await criarPedidoPelaTela(page)
    const principal = page
      .getByRole("region", { name: "Próxima etapa" })
      .getByRole("button", { name: "Confirmar pedido" })
    await expect(principal).toBeInViewport()
    await expect(page.getByRole("button", { name: "Registrar pagamento" })).toHaveAttribute("aria-expanded", "false")
  })

  test("kanban: mostra o pedido na coluna e muda o status pelo menu do card (RF-402, RF-403)", async ({ page, isMobile }) => {
    const { nomeCliente } = await criarPedidoPelaTela(page)
    await page.goto("/pedidos")
    await page.getByRole("button", { name: "Visão kanban" }).click()
    if (isMobile) {
      await expect(page.getByRole("tab", { name: /Pendente\s*1/ })).toHaveAttribute("aria-selected", "true")
    } else {
      await expect(page.getByRole("heading", { name: "Pendente", exact: true })).toBeVisible()
    }
    await expect(page.getByText(new RegExp(nomeCliente))).toBeVisible()

    await page.getByRole("button", { name: "Ações do pedido #1" }).click()
    const resposta = page.waitForResponse((r) => r.url().includes("/status") && r.request().method() === "POST")
    await page.getByRole("menuitem", { name: "Mover para confirmado" }).or(page.getByRole("button", { name: "Mover para confirmado" })).first().click()
    expect((await resposta).ok()).toBe(true)
    if (isMobile) {
      await page.getByRole("tab", { name: /Confirmado\s*1/ }).click()
    }
    await expect(page.getByRole("button", { name: "Ações do pedido #1" })).toBeVisible()
    await page.reload()
    await page.getByRole("button", { name: "Visão kanban" }).click()
    await page.getByRole("button", { name: "Ações do pedido #1" }).click()
    await expect(page.getByText("Mover para em produção")).toBeVisible()
    await expect(page.getByText("Voltar para pendente")).toBeVisible()

    // Movimentação para trás: volta o pedido para "Pendente".
    const volta = page.waitForResponse((r) => r.url().includes("/status") && r.request().method() === "POST")
    await page.getByRole("menuitem", { name: "Voltar para pendente" }).or(page.getByRole("button", { name: "Voltar para pendente" })).first().click()
    expect((await volta).ok()).toBe(true)
  })

  test("RF-402: no celular o kanban vira abas com contagem", async ({ page, isMobile }) => {
    test.skip(!isMobile)
    await criarPedidoPelaTela(page)
    await page.goto("/pedidos")
    await page.getByRole("button", { name: "Visão kanban" }).click()
    await expect(page.getByRole("tab", { name: /Pendente\s*1/ })).toHaveAttribute("aria-selected", "true")
    await page.getByRole("tab", { name: /Confirmado/ }).click()
    await expect(page.getByRole("heading", { name: "Nenhum pedido confirmado" })).toBeVisible()
  })

  test("kanban: arrasta o card para a coluna seguinte com o mouse (RF-403)", async ({ page, isMobile }) => {
    test.skip(isMobile, "Arrasto é por mouse; no celular o menu do card faz a mudança.")
    const { nomeCliente } = await criarPedidoPelaTela(page)
    await page.goto("/pedidos")
    await page.getByRole("button", { name: "Visão kanban" }).click()
    const card = page.getByText(nomeCliente, { exact: true })
    const destino = page.getByRole("heading", { name: "Confirmado", exact: true })
    await expect(card).toBeVisible()
    const resposta = page.waitForResponse((r) => r.url().includes("/status") && r.request().method() === "POST")
    const origemBox = (await card.boundingBox())!
    const destinoBox = (await destino.boundingBox())!
    await page.mouse.move(origemBox.x + 5, origemBox.y + 5)
    await page.mouse.down()
    await page.mouse.move(destinoBox.x + 20, destinoBox.y + 80, { steps: 12 })
    await page.mouse.up()
    expect((await resposta).ok()).toBe(true)
  })
})
