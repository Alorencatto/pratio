import { expect, type Page } from "@playwright/test"

import { cadastrarPelaTela } from "./ajudantes"
import { PRODUTO_DE_PRODUCAO, semearProducao } from "./ajudantes-producao"

async function criarEConfirmarPedido(page: Page, idUsuario: string) {
  await page.goto("/pedidos/novo")
  const nomeCliente = `Cliente ${idUsuario}`
  await page.getByLabel("Nome do novo cliente").fill(nomeCliente)
  await page.getByLabel("Telefone com DDD").fill(`(11) 9${Date.now().toString().slice(-8)}`)
  await page.getByRole("button", { name: "Cadastrar cliente" }).click()
  await expect(page.getByText(new RegExp(`Selecionado: ${nomeCliente}`))).toBeVisible()
  await page.getByRole("tab", { name: "2. Produtos" }).click()
  await page.getByRole("button", { name: "Adicionar" }).click()
  await page.getByLabel(`Quantidade de ${PRODUTO_DE_PRODUCAO}`).fill("8")
  await page.getByLabel(`Quantidade de ${PRODUTO_DE_PRODUCAO}`).press("Tab")
  await expect(page.getByLabel(`Quantidade de ${PRODUTO_DE_PRODUCAO}`)).toHaveValue("8")
  await page.getByRole("button", { name: "Criar pedido" }).last().click()
  const salvarMesmoAssim = page.getByRole("button", { name: "Salvar mesmo assim" })
  await Promise.race([
    page.waitForURL(/\/pedidos$/),
    salvarMesmoAssim.waitFor({ state: "visible" }),
  ])
  if (await salvarMesmoAssim.isVisible()) await salvarMesmoAssim.click()
  await expect(page).toHaveURL(/\/pedidos$/)
  const pedido = page.getByRole("link", { name: /#1/ })
  await expect(pedido).toBeVisible()
  await page.goto((await pedido.getAttribute("href"))!)
  await expect(page).toHaveURL(/\/pedidos\/[^/]+$/)
  await page.getByRole("button", { name: "Confirmar pedido" }).click()
  await expect(page.getByRole("button", { name: "Confirmar pedido" })).toHaveCount(0)
}

export async function prepararDono(page: Page) {
  const usuario = await cadastrarPelaTela(page)
  await semearProducao(usuario.email)
  await criarEConfirmarPedido(page, usuario.id)
  return usuario
}
