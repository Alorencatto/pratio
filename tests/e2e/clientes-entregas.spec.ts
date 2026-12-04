import { expect, test } from "@playwright/test"

import { cadastrarPelaTela, confirmarEmailDeTeste, criarProdutoParaPedido } from "./ajudantes"

function dataFutura(dias = 2) {
  const data = new Date()
  data.setDate(data.getDate() + dias)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`
}

test.describe("S7 — clientes completos, LGPD e agenda de entregas (RF-601/603/701-703)", () => {
  test("pedido manual com entrega e consentimento -> cliente -> histórico -> agenda do dia", async ({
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

    // 1. Cadastro de cliente com LGPD, marketing e endereço
    const clienteResp = await page.request.post("/api/v1/clientes", {
      headers: { Origin: origem },
      data: {
        nome: "Mariana S7",
        telefone: "11987654321",
        consentimentoLgpd: true,
        aceitaMarketing: true,
        enderecos: [
          {
            logradouro: "Av. Paulista",
            numero: "1000",
            bairro: "Bela Vista",
            cidade: "São Paulo",
            uf: "SP",
            padrao: true,
          },
        ],
      },
    })
    expect(clienteResp.ok(), await clienteResp.text()).toBe(true)
    const cliente = (await clienteResp.json()) as { id: string }

    // 2. Pedido manual com entrega e taxa fixa
    const pedidoResp = await page.request.post("/api/v1/pedidos", {
      headers: { Origin: origem },
      data: {
        clienteId: cliente.id,
        itens: [{ produtoId: produto.id, quantidade: 2 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: data,
        taxaEntregaCentavos: 800,
        enderecoEntrega: {
          logradouro: "Av. Paulista",
          numero: "1000",
          bairro: "Bela Vista",
          cidade: "São Paulo",
          uf: "SP",
        },
        confirmarAoCriar: true,
      },
    })
    expect(pedidoResp.ok(), await pedidoResp.text()).toBe(true)

    // 3. Backoffice: cliente aparece em /clientes e tem endereço, LGPD, marketing e histórico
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

    // 4. Agenda de entregas do dia mostra o pedido agrupado por bairro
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
