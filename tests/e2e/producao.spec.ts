import { expect, test, type Page } from "@playwright/test"

import {
  definirPapel,
  INSUMO_CAIXA,
  INSUMO_FARINHA,
  MODO_PREPARO_COBERTURA,
  MODO_PREPARO_MASSA,
  PRODUTO_DE_PRODUCAO,
} from "./ajudantes-producao"
import { prepararDono } from "./ajudantes-producao-ui"

async function fotografar(page: Page, nome: string, projeto: string) {
  for (const esquema of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: esquema })
    await page.screenshot({ path: `test-results/s6/${nome}-${projeto}-${esquema}.png`, fullPage: true })
  }
  await page.emulateMedia({ colorScheme: "light" })
}

test.describe("RF-501 a RF-504 e RF-508: produção planejada e lista de compras", () => {
  test("pedido criado e confirmado na UI → Hoje → produção → lista gerada pelo Hoje → marcar comprado → compartilhar", async ({ page, context }, info) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined)
    await prepararDono(page)

    // Hoje: produzir e comprar vêm primeiro.
    await page.goto("/hoje")
    await expect(page.getByRole("heading", { name: "Produzir" })).toBeVisible()
    await expect(page.getByText(PRODUTO_DE_PRODUCAO).first()).toBeVisible()
    await expect(page.getByText("8 un").first()).toBeVisible()
    await expect(page.getByRole("heading", { name: "Comprar" })).toBeVisible()
    await expect(page.getByText(INSUMO_FARINHA).first()).toBeVisible()
    await expect(page.getByRole("heading", { name: "Pagamentos" })).toBeVisible()
    await fotografar(page, "hoje", info.project.name)

    // Produção: necessidade planejada por produto e por insumo, com custo para o Dono.
    await page.getByRole("link", { name: "Ver produção" }).first().click()
    await expect(page).toHaveURL(/\/producao\?de=/)
    await expect(page.getByRole("heading", { name: "Produção", level: 1 })).toBeVisible()
    await expect(page.getByText(/Necessidade planejada/).first()).toBeVisible()
    await expect(page.getByText(PRODUTO_DE_PRODUCAO).first()).toBeVisible()
    await expect(page.getByText("2 kg").first()).toBeVisible()
    await expect(page.getByText("Custo de produção estimado: R$ 22,00").first()).toBeVisible()
    await expect(page.getByText("Custo estimado das compras: R$ 25,00").first()).toBeVisible()
    await fotografar(page, "producao", info.project.name)

    // Ação rápida do Hoje gera a lista de compras do dia.
    await page.goto("/hoje")
    await page.getByRole("button", { name: "Gerar lista de compras" }).click()
    await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)
    const urlDaLista = page.url()
    await expect(page.getByText("0 de 2 comprados")).toBeVisible()
    await expect(page.getByText(/Versão 1/).first()).toBeVisible()
    await expect(page.getByText(INSUMO_CAIXA).first()).toBeVisible()
    await expect(page.getByText("R$ 25,00").filter({ visible: true }).first()).toBeVisible()

    // Marcar comprado: otimista e persistido.
    await page.getByRole("checkbox", { name: `Marcar ${INSUMO_FARINHA} como comprado` }).check()
    await expect(page.getByText("1 de 2 comprados")).toBeVisible()
    await page.reload()
    await expect(page.getByText("1 de 2 comprados")).toBeVisible()
    await expect(page.getByRole("checkbox", { name: `Marcar ${INSUMO_FARINHA} como comprado` })).toBeChecked()

    // Compartilhar: texto sem dados indevidos e PDF.
    const texto = await page.request.get(`${urlDaLista.replace(/\/listas-compras\//, "/api/v1/listas-compras/")}/texto`)
    expect(texto.status()).toBe(200)
    expect(((await texto.json()) as { texto: string }).texto).toContain(INSUMO_FARINHA)
    const pdf = await page.request.get(`${urlDaLista.replace(/\/listas-compras\//, "/api/v1/listas-compras/")}/pdf`)
    expect(pdf.headers()["content-type"]).toContain("application/pdf")
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF")
    const popup = page.waitForEvent("popup")
    await page.getByRole("button", { name: "Enviar no WhatsApp" }).click()
    await expect(await popup).toHaveURL(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//)
    await fotografar(page, "lista", info.project.name)

    // Nova versão é explícita e preserva a anterior.
    await page.getByRole("button", { name: "Gerar nova lista" }).click()
    await expect(page.getByRole("dialog").getByText(/A versão 1 continua salva/)).toBeVisible()
    await page.getByRole("dialog").getByRole("button", { name: "Gerar nova versão" }).click()
    await expect(page.getByText(/Versão 2/).first()).toBeVisible()
    await expect(page.getByText("0 de 2 comprados")).toBeVisible()
    await page.goto(urlDaLista)
    await expect(page.getByText("1 de 2 comprados")).toBeVisible()
  })

  test("falha ao salvar a marcação desfaz a mudança e explica", async ({ page }) => {
    await prepararDono(page)
    await page.goto("/producao")
    await page.getByRole("button", { name: "Gerar lista de compras" }).click()
    await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)

    await page.route("**/api/v1/listas-compras/*", async (rota) => {
      if (rota.request().method() === "PUT") {
        await rota.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Falha simulada.", code: "ERRO_INTERNO" }) })
      } else await rota.continue()
    })
    const caixa = page.getByRole("checkbox", { name: `Marcar ${INSUMO_CAIXA} como comprado` })
    await caixa.check()
    await expect(page.getByText("Marcação não salva")).toBeVisible()
    await expect(caixa).not.toBeChecked()
    await expect(page.getByText("0 de 2 comprados")).toBeVisible()
  })

  test("pendentes só entram quando o filtro é ligado e fica marcado", async ({ page }) => {
    await prepararDono(page)
    await page.goto("/producao")
    await expect(page.getByText("Pedidos pendentes incluídos")).toHaveCount(0)
    await page.getByRole("switch", { name: "Incluir pedidos pendentes" }).click()
    await expect(page).toHaveURL(/incluirPendentes=true/)
    await expect(page.getByText("Pedidos pendentes incluídos")).toBeVisible()
  })

  test("Cozinha vê produção, ficha, folha e lista sem nenhum custo (D50, #194)", async ({ page }) => {
    const usuario = await prepararDono(page)
    const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as { itens: { dataEntrega: string }[] }
    const entrega = pedidos[0]?.dataEntrega
    await definirPapel(usuario.email, "COZINHA")

    await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
    await expect(page.getByText(PRODUTO_DE_PRODUCAO).first()).toBeVisible()
    await expect(page.getByText(INSUMO_FARINHA).first()).toBeVisible()
    await expect(page.locator("body")).not.toContainText("R$")
    await expect(page.locator("body")).not.toContainText("Custo")

    await page.getByRole("button", { name: `Ver detalhes de ${PRODUTO_DE_PRODUCAO}` }).click()
    const painel = page.getByRole("dialog")
    await expect(painel.getByText("Insumos para 8 unidades")).toBeVisible()
    await expect(painel.getByText(MODO_PREPARO_MASSA)).toBeVisible()
    await expect(painel.getByText(MODO_PREPARO_COBERTURA)).toBeVisible()
    await expect(page.locator("body")).not.toContainText("R$")
    await expect(page.locator("body")).not.toContainText("Custo")
    await painel.getByRole("button", { name: "Fechar" }).click()

    await page.goto(`/producao/foco?data=${entrega}&incluirPendentes=false`)
    await page.getByRole("button", { name: "Ficha técnica" }).first().click()
    const ficha = page.getByRole("dialog", { name: `Ficha técnica de ${PRODUTO_DE_PRODUCAO}` })
    await expect(ficha.getByText(MODO_PREPARO_MASSA)).toBeVisible()
    await expect(ficha.getByText(MODO_PREPARO_COBERTURA)).toBeVisible()
    await expect(page.locator("body")).not.toContainText("R$")
    await expect(page.locator("body")).not.toContainText("Custo")

    await page.goto(`/producao/imprimir?de=${entrega}&ate=${entrega}&incluirPendentes=false&incluirPreparo=true`)
    await expect(page.getByText(MODO_PREPARO_MASSA)).toBeVisible()
    await expect(page.getByText(MODO_PREPARO_COBERTURA)).toBeVisible()
    await expect(page.locator("body")).not.toContainText("R$")
    await expect(page.locator("body")).not.toContainText("Custo")

    await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
    await page.getByRole("button", { name: "Gerar lista de compras" }).click()
    await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)
    await expect(page.getByText(INSUMO_CAIXA).first()).toBeVisible()
    await expect(page.locator("body")).not.toContainText("R$")
    await expect(page.locator("body")).not.toContainText("Custo")

    await page.goto("/hoje")
    await expect(page.getByRole("link", { name: /^Pedidos de hoje:/ })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Pagamentos" })).toHaveCount(0)
    await expect(page.locator("body")).not.toContainText("R$")
  })

  test("celular: alvos de toque com 44 px e sem rolagem horizontal em Hoje, produção e lista", async ({ page, isMobile }) => {
    test.skip(!isMobile, "só no Pixel 7")
    await prepararDono(page)
    await page.goto("/producao")
    await page.getByRole("button", { name: "Gerar lista de compras" }).click()
    await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)
    const lista = new URL(page.url()).pathname

    for (const rota of ["/hoje", "/producao", lista]) {
      await page.goto(rota)
      await page.waitForLoadState("networkidle")
      const pequenos = await page
        .locator("button:visible, a:visible, [role=checkbox]:visible, [role=switch]:visible, input:visible")
        .evaluateAll((els) =>
          els
            .map((e) => ({ nome: e.getAttribute("aria-label") || e.textContent?.trim().slice(0, 30) || e.tagName, r: e.getBoundingClientRect() }))
            .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
            .map(({ nome, r }) => `${nome} ${Math.round(r.width)}x${Math.round(r.height)}`),
        )
      expect(pequenos, `alvos pequenos em ${rota}`).toEqual([])
      const transborda = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
      expect(transborda, `rolagem horizontal em ${rota}`).toBe(false)
    }
  })

  test("#199: gera a lista da semana, agrupa por fornecedor e compartilha o retrato congelado", async ({ page }) => {
    await prepararDono(page)
    await page.goto("/producao")
    await page.getByRole("button", { name: "Gerar lista da semana" }).click()
    await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)
    const urlDaLista = page.url()
    await expect(page.getByRole("heading", { name: /Versão 1|Compras de/ }).first()).toBeVisible()
    await expect(page.getByText(/Versão 1/).first()).toBeVisible()

    await page.getByRole("radio", { name: "Fornecedor" }).click()
    await expect(page.getByRole("heading", { name: "Sem fornecedor" })).toBeVisible()
    await expect(page.getByText(INSUMO_FARINHA).first()).toBeVisible()
    await expect(page.getByText("R$ 25,00").filter({ visible: true }).first()).toBeVisible()

    const texto = await page.request.get(`${urlDaLista.replace(/\/listas-compras\//, "/api/v1/listas-compras/")}/texto?agrupar=fornecedor`)
    expect(texto.status()).toBe(200)
    const corpo = (await texto.json()) as { texto: string }
    expect(corpo.texto).toContain("*Sem fornecedor*")
    expect(corpo.texto).toContain(INSUMO_FARINHA)
    expect(corpo.texto).toMatch(/embalagens?/)
    expect(corpo.texto).toContain("Custo estimado:")

    const pdf = await page.request.get(`${urlDaLista.replace(/\/listas-compras\//, "/api/v1/listas-compras/")}/pdf?agrupar=fornecedor`)
    expect(pdf.headers()["content-type"]).toContain("application/pdf")
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF")

    await page.getByRole("radio", { name: "Categoria" }).click()
    await expect(page.getByText(/Versão 1/).first()).toBeVisible()
  })

  test("#199: Cozinha agrupa por fornecedor sem nenhum custo", async ({ page }) => {
    const usuario = await prepararDono(page)
    await definirPapel(usuario.email, "COZINHA")
    await page.goto("/producao")
    await page.getByRole("button", { name: "Gerar lista da semana" }).click()
    await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)
    await page.getByRole("radio", { name: "Fornecedor" }).click()
    await expect(page.getByRole("heading", { name: "Sem fornecedor" })).toBeVisible()
    await expect(page.locator("body")).not.toContainText("R$")
    await expect(page.locator("body")).not.toContainText("Custo")
    const texto = await page.request.get(`${page.url().replace(/\/listas-compras\//, "/api/v1/listas-compras/")}/texto?agrupar=fornecedor`)
    const corpo = (await texto.json()) as { texto: string }
    expect(corpo.texto).toContain("*Sem fornecedor*")
    expect(corpo.texto).not.toContain("R$")
    expect(corpo.texto.toLowerCase()).not.toContain("custo")
  })

  test("Atendente não acessa produção nem lista de compras", async ({ page }) => {
    const usuario = await prepararDono(page)
    await definirPapel(usuario.email, "ATENDENTE")
    await page.goto("/producao")
    await expect(page).toHaveURL(/\/hoje$/)
    await expect(page.getByRole("heading", { name: "Produzir" })).toHaveCount(0)
    const api = await page.request.get("/api/v1/producao?de=2026-01-01")
    expect(api.status()).toBe(403)
  })
})

test("RF-505/803: conclui ordem do dia e exibe a baixa no estoque", async ({ page }) => {
  await prepararDono(page)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(ativar.ok()).toBe(true)
  const consulta = await page.request.get("/api/v1/estoque/insumos")
  expect(consulta.ok()).toBe(true)
  const { itens: estoque } = await consulta.json() as { itens: { id: string; unidadeBase: string }[] }
  for (const item of estoque) {
    const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
      headers, data: { insumoId: item.id, tipo: "ENTRADA", quantidade: item.unidadeBase === "G" ? "2500" : "10", motivo: "Contagem inicial" },
    })
    expect(entrada.ok(), await entrada.text()).toBe(true)
  }

  const { itens: pedidos } = await (await page.request.get("/api/v1/pedidos?limite=15")).json() as { itens: { dataEntrega: string }[] }
  const entrega = pedidos[0]?.dataEntrega
  await page.goto(`/producao?de=${entrega}&ate=${entrega}`)
  await page.getByRole("button", { name: "Gerar ordem de produção" }).click()
  await page.getByLabel(`Quantidade produzida de ${PRODUTO_DE_PRODUCAO}`).fill("2")
  await page.getByRole("button", { name: "Concluir produção", exact: true }).click()
  await page.getByRole("button", { name: "Confirmar baixa e concluir" }).click()
  await expect(page.getByText("Concluída", { exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator("#astryx-app-shell-main").getByText("2 produzida(s)", { exact: true })).toBeVisible()
  await page.goto("/estoque")
  await page.getByPlaceholder("Buscar pelo nome do insumo").fill(INSUMO_FARINHA)
  await page.getByRole("button", { name: "Gerenciar", exact: true }).click()
  await expect(page.getByRole("heading", { name: "2.000 g" })).toBeVisible()
  await page.getByRole("tab", { name: "3. Histórico" }).click()
  await expect(page.getByText("Produção", { exact: true }).first()).toBeVisible()
})

test("#44: a lista de compras desconta o saldo e só marca os insumos que faltam", async ({ page }) => {
  await prepararDono(page)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: true, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: false },
  })
  expect(ativar.ok()).toBe(true)
  const { itens } = await (await page.request.get("/api/v1/estoque/insumos")).json() as { itens: { id: string; unidadeBase: string }[] }
  for (const item of itens) {
    const entrada = await page.request.post("/api/v1/estoque/movimentacoes", {
      headers, data: { insumoId: item.id, tipo: "ENTRADA", quantidade: item.unidadeBase === "G" ? "1500" : "8", motivo: "Contagem inicial" },
    })
    expect(entrada.ok(), await entrada.text()).toBe(true)
  }
  await page.goto("/producao")
  await page.getByRole("button", { name: "Gerar lista de compras", exact: true }).click()
  await expect(page).toHaveURL(/\/listas-compras\/[^/]+$/)
  await expect(page.getByText(/Estoque: 1,5 kg · Falta: 500 g/).first()).toBeVisible()
  await expect(page.getByText(/Coberto pelo estoque/).first()).toBeVisible()
  await expect(page.getByLabel(`Marcar ${INSUMO_CAIXA} como comprado`)).toHaveCount(0)
  await expect(page.getByText("0 de 1 comprados", { exact: true })).toBeVisible()
  await page.getByLabel(`Marcar ${INSUMO_FARINHA} como comprado`).click()
  await expect(page.getByText("1 de 1 comprados", { exact: true })).toBeVisible()
})

test("RF-901/902: exibe resumo e margens do pedido confirmado", async ({ page }) => {
  await prepararDono(page)
  const headers = { Origin: new URL(page.url()).origin }
  const ativar = await page.request.put("/api/v1/negocio/modulos", {
    headers, data: { ESTOQUE: false, NUTRICAO: false, ENTREGAS: false, ASSINATURAS: false, FINANCEIRO: true },
  })
  expect(ativar.ok()).toBe(true)
  await page.goto("/financeiro")
  await expect(page.getByRole("heading", { name: "Financeiro", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Margem por pedido" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Margem por produto" })).toBeVisible()
  await expect(page.getByRole("cell", { name: PRODUTO_DE_PRODUCAO, exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "#1", exact: true })).toBeVisible()
  await expect(page.getByRole("cell", { name: "72,5%", exact: true }).first()).toBeVisible()
})
