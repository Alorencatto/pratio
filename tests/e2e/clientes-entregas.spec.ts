import { expect, test } from "@playwright/test"

import { cadastrarPelaTela, confirmarEmailDeTeste, criarProdutoParaPedido } from "./ajudantes"

function dataFutura(dias = 2) {
  const data = new Date()
  data.setDate(data.getDate() + dias)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`
}

test.describe("S7 — clientes completos, LGPD e agenda de entregas (RF-601/603/701-703)", () => {
  test("checkout público com entrega e consentimento -> cliente -> histórico -> agenda do dia", async ({
    page,
  }) => {
    const usuario = await cadastrarPelaTela(page)
    await confirmarEmailDeTeste(usuario.email)
    const produto = await criarProdutoParaPedido(usuario.email)
    const data = dataFutura(3)
    const origem = new URL(page.url()).origin

    // Habilita entrega com taxa fixa de R$ 8,00 no negócio
    const atualizaNegocio = await page.request.put("/api/v1/negocio", {
      headers: { Origin: origem },
      data: {
        nome: "Cozinha S7 E2E",
        aceitaRetirada: true,
        aceitaEntrega: true,
        taxaEntregaPadraoCentavos: 800,
        pedidoMinimoCentavos: 0,
        antecedenciaMinimaHoras: 0,
      },
    })
    expect(atualizaNegocio.ok(), await atualizaNegocio.text()).toBe(true)

    // Cria e publica cardápio para a data futura
    const criado = await page.request.post("/api/v1/cardapios", {
      headers: { Origin: origem },
      data: {
        titulo: "Cardápio S7 E2E",
        tipo: "DIA",
        dataInicio: data,
        dataFim: data,
        corteEm: null,
        mensagemTopo: null,
        itens: [{ produtoId: produto.id, data: null, precoCentavos: 2500, limiteQuantidade: 10 }],
      },
    })
    expect(criado.ok(), await criado.text()).toBe(true)
    const cardapio = (await criado.json()) as { id: string }
    const pub = await page.request.post(`/api/v1/cardapios/${cardapio.id}/publicar`, {
      headers: { Origin: origem },
    })
    expect(pub.ok(), await pub.text()).toBe(true)

    // 1. Fluxo público: vitrine -> checkout com entrega, taxa fixa visível, LGPD e opt-in marketing
    await page.goto(`/${produto.slug}`)
    await page.getByLabel(`Quantidade de ${produto.nome}`).fill("2")
    await page.getByLabel(`Quantidade de ${produto.nome}`).press("Tab")
    await page.getByRole("button", { name: "Continuar para checkout" }).click()
    await expect(page).toHaveURL(new RegExp(`/${produto.slug}/checkout$`))

    await page.getByLabel("Nome").fill("Mariana S7")
    await page.getByLabel("Telefone com DDD").fill("11987654321")
    await page.getByLabel("Recebimento").click()
    await page.getByRole("option", { name: /Entrega \(R\$\s*8,00\)/i }).click()

    await page.getByLabel("Rua").fill("Av. Paulista")
    await page.getByLabel("Número").fill("1000")
    await page.getByLabel("Bairro").fill("Bela Vista")
    await page.getByLabel("Cidade").fill("São Paulo")
    await page.getByLabel("UF").fill("SP")

    // Taxa fixa e total (2 x 25 + 8 = 58) visíveis antes da confirmação
    await expect(page.getByText(/Taxa de entrega:\s*R\$\s*8,00/)).toBeVisible()
    await expect(page.getByText(/Total:\s*R\$\s*58,00/)).toBeVisible()

    // Consentimento LGPD + opt-in marketing
    await page.getByRole("checkbox", { name: /aceito o uso dos meus dados/i }).click()
    await page.getByRole("checkbox", { name: /quero receber novidades/i }).click()
    await page.getByRole("button", { name: "Confirmar pedido" }).click()
    await expect(page).toHaveURL(new RegExp(`/${produto.slug}/pedido/[^/]+$`))

    // 2. Backoffice: cliente aparece em /clientes e tem endereço, LGPD, marketing e histórico
    await page.goto("/clientes")
    await expect(page.getByRole("heading", { name: "Clientes", exact: true })).toBeVisible()
    await page.getByRole("link", { name: "Mariana S7" }).click()
    await expect(page).toHaveURL(/\/clientes\/[^/]+$/)
    await expect(page.getByText("Bela Vista")).toBeVisible()
    await expect(page.getByText(/Registrado em/)).toBeVisible()
    await expect(page.getByText("Opt-in de marketing ativo").first()).toBeVisible()
    await expect(page.getByText(/Total gasto:\s*R\$\s*58,00/)).toBeVisible()

    // Revogar marketing no detalhe do cliente
    const revogarResp = page.waitForResponse(
      (res) => res.url().includes("/api/v1/clientes/") && res.request().method() === "PUT",
    )
    await page.getByRole("button", { name: "Revogar marketing" }).click()
    expect((await revogarResp).ok()).toBe(true)
    await expect(page.getByText("Não aceita comunicações de marketing").first()).toBeVisible()

    // 3. Agenda de entregas do dia mostra o pedido agrupado por bairro
    await page.goto(`/entregas?data=${data}`)
    await expect(page.getByRole("heading", { name: "Entregas do dia", exact: true })).toBeVisible()
    await expect(page.getByRole("heading", { name: /Bela Vista/ })).toBeVisible()
    await expect(page.getByText(/Mariana S7/)).toBeVisible()
    await expect(page.getByRole("link", { name: "Abrir mapa" })).toBeVisible()
  })
})

test("RF-703: Dono confirma a anonimização de um cliente", async ({ page }) => {
  await cadastrarPelaTela(page)
  const origin = new URL(page.url()).origin
  const resposta = await page.request.post("/api/v1/clientes", {
    headers: { Origin: origin },
    data: { nome: "Cliente para anonimizar", telefone: "11912345678" },
  })
  expect(resposta.ok(), await resposta.text()).toBe(true)
  const cliente = await resposta.json() as { id: string }

  await page.goto(`/clientes/${cliente.id}`)
  await page.getByRole("button", { name: "Anonimizar cliente", exact: true }).click()
  await page.getByRole("button", { name: "Cancelar anonimização", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Cliente para anonimizar" })).toBeVisible()
  await page.getByRole("button", { name: "Anonimizar cliente", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar anonimização", exact: true }).click()
  await expect(page).toHaveURL(/\/clientes$/)
  await page.goto(`/clientes/${cliente.id}`)
  await expect(page.getByText("Dados de contato removidos.", { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Anonimizar cliente" })).toHaveCount(0)
})
