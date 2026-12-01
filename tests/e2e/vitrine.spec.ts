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

  for (const encomenda of [false, true]) test(encomenda
    ? "RF-413: encomenda cobra o sinal e depois o saldo"
    : "RF-311: acompanhamento mostra QR e Pix copia e cola", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    const usuario = await cadastrarPelaTela(page)
    await confirmarEmailDeTeste(usuario.email)
    const produto = await criarProdutoParaPedido(usuario.email)
    const data = proximaData()
    const origem = new URL(page.url()).origin

    // O PUT do negócio recebe o formulário completo: parte da configuração atual e liga o Pix com recebedor.
    const atual = (await (await page.request.get("/api/v1/negocio")).json()) as {
      descricao: string | null
      email: string | null
      telefone: string | null
      whatsapp: string | null
      corPrimaria: string | null
      termos: unknown
      politicasComerciais: string | null
      horarioCorte: string | null
      antecedenciaMinimaHoras: number
      aceitaRetirada: boolean
      aceitaEntrega: boolean
      taxaEntregaPadraoCentavos: number
      pedidoMinimoCentavos: number
    }
    const configuracao = await page.request.put("/api/v1/negocio", {
      headers: { Origin: origem },
      data: {
        descricao: atual.descricao ?? "",
        email: atual.email ?? "",
        telefone: atual.telefone ?? "",
        whatsapp: atual.whatsapp ?? "",
        corPrimaria: atual.corPrimaria ?? "#16A34A",
        termos: atual.termos,
        politicasComerciais: atual.politicasComerciais ?? "",
        sinalPadraoPercentual: "20",
        chavePix: "529.982.247-25",
        pixNomeRecebedor: "Cozinha E2E",
        pixCidadeRecebedor: "Sao Paulo",
        horarioCorte: atual.horarioCorte ?? "",
        antecedenciaMinimaHoras: atual.antecedenciaMinimaHoras,
        aceitaRetirada: atual.aceitaRetirada,
        aceitaEntrega: atual.aceitaEntrega,
        taxaEntregaPadraoCentavos: atual.taxaEntregaPadraoCentavos,
        pedidoMinimoCentavos: atual.pedidoMinimoCentavos,
      },
    })
    expect(configuracao.ok(), await configuracao.text()).toBe(true)

    const criado = await page.request.post("/api/v1/cardapios", {
      headers: { Origin: origem },
      data: { titulo: "Cardápio Pix E2E", tipo: encomenda ? "ENCOMENDA" : "DIA", sinalPercentual: encomenda ? 25 : null, dataInicio: data, dataFim: data, corteEm: null, mensagemTopo: null, itens: [{ produtoId: produto.id, data: null, precoCentavos: null, limiteQuantidade: 5 }] },
    })
    expect(criado.ok(), await criado.text()).toBe(true)
    const cardapio = (await criado.json()) as { id: string }
    expect((await page.request.post(`/api/v1/cardapios/${cardapio.id}/publicar`, { headers: { Origin: origem } })).ok()).toBe(true)

    await page.goto(`/${produto.slug}`)
    await page.getByLabel(`Quantidade de ${produto.nome}`).fill("2")
    await page.getByLabel(`Quantidade de ${produto.nome}`).press("Tab")
    await page.getByRole("button", { name: "Continuar para checkout" }).click()
    await page.getByLabel("Nome").fill("Cliente do Pix")
    await page.getByLabel("Telefone com DDD").fill("11912345679")
    await page.getByRole("checkbox", { name: /aceito o uso dos meus dados/i }).click()
    await page.getByRole("button", { name: "Confirmar pedido" }).click()
    await expect(page).toHaveURL(new RegExp(`/${produto.slug}/pedido/[^/]+$`))

    if (encomenda) {
      await expect(page.getByRole("heading", { name: "Pague o sinal com Pix" })).toBeVisible()
      await expect(page.getByRole("img", { name: /QR code do Pix de R\$\s6,00/ })).toBeVisible()
      const lista = await page.request.get("/api/v1/pedidos")
      expect(lista.ok()).toBe(true)
      const { itens } = await lista.json()
      const pagamento = await page.request.post(`/api/v1/pedidos/${itens[0].id}/pagamentos`, {
        headers: { Origin: origem }, data: { metodo: "PIX", valorCentavos: 600 },
      })
      expect(pagamento.ok(), await pagamento.text()).toBe(true)
      await page.reload()
      await expect(page.getByRole("img", { name: /QR code do Pix de R\$\s18,00/ })).toBeVisible()
      return
    }

    await expect(page.getByRole("heading", { name: "Pague com Pix" })).toBeVisible()
    await expect(page.getByRole("img", { name: /QR code do Pix de R\$\s24,00/ })).toBeVisible()
    const codigo = page.getByRole("textbox", { name: "Pix copia e cola" })
    await expect(codigo).toHaveValue(/^000201.*540524\.00.*PED000001.*6304[0-9A-F]{4}$/)
    await page.getByRole("button", { name: "Copiar código Pix" }).click()
    await expect(page.getByText("Código Pix copiado").first()).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await codigo.inputValue())
    // Gerar o QR não confirma pagamento.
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
