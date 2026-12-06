import { randomUUID } from "node:crypto"
import { Client } from "pg"
import { expect, test } from "@playwright/test"

import { urlBancoDeTeste } from "../banco-de-teste"
import { cadastrarPelaTela } from "./ajudantes"

test("RF-203: pagina 16 produtos em páginas de 15, filtra e preserva a consulta na URL", async ({ page }) => {
  const usuario = await cadastrarPelaTela(page)
  const banco = new Client({ connectionString: urlBancoDeTeste() })
  await banco.connect()
  try {
    const membro = await banco.query<{ tenantId: string }>(
      `SELECT m."tenantId" FROM memberships m JOIN users u ON u.id = m."userId" WHERE u.email = $1`,
      [usuario.email],
    )
    for (let numero = 1; numero <= 16; numero++) {
      await banco.query(
        `INSERT INTO produtos (id, "tenantId", nome, tipo, "rotuloUnidadeVenda", "precoVendaCentavos", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'OUTRO', 'un', 1200, NOW(), NOW())`,
        [randomUUID(), membro.rows[0].tenantId, `Produto Lista ${String(numero).padStart(2, "0")}`],
      )
    }
    await banco.query(
      `INSERT INTO produtos (id, "tenantId", nome, tipo, "rotuloUnidadeVenda", "precoVendaCentavos", ativo, "createdAt", "updatedAt") VALUES ($1, $2, 'Produto Inativo', 'OUTRO', 'un', 1200, false, NOW(), NOW())`,
      [randomUUID(), membro.rows[0].tenantId],
    )
  } finally {
    await banco.end()
  }

  await page.goto("/produtos")
  if (page.viewportSize()!.width <= 768) {
    await expect(page.getByRole("link", { name: /^Produto Lista \d+$/ })).toHaveCount(15)
    const controles = page.getByRole("navigation", { name: "Páginas de produtos" }).getByRole("button")
    for (const controle of await controles.all()) {
      const caixa = await controle.boundingBox()
      expect(caixa!.width).toBeGreaterThanOrEqual(44)
      expect(caixa!.height).toBeGreaterThanOrEqual(44)
    }
  } else {
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(16)
  }
  await page.getByRole("button", { name: /próxima/i }).click()
  await expect(page.getByRole("link", { name: "Produto Lista 16" })).toBeVisible()
  await page.getByRole("button", { name: /anterior/i }).click()
  await expect(page.getByRole("link", { name: "Produto Lista 01" })).toBeVisible()

  await page.getByRole("textbox", { name: "Buscar produto" }).fill("Produto Lista 16")
  await expect(page).toHaveURL(/busca=Produto(?:\+|%20)Lista(?:\+|%20)16/)
  await page.reload()
  await expect(page.getByRole("textbox", { name: "Buscar produto" })).toHaveValue("Produto Lista 16")
  await expect(page.getByRole("link", { name: "Produto Lista 16" })).toBeVisible()

  await page.getByRole("textbox", { name: "Buscar produto" }).fill("nome impossível")
  await expect(page.getByRole("button", { name: "Limpar filtros" })).toBeVisible()
  await page.getByRole("button", { name: "Limpar filtros" }).click()
  await expect(page).not.toHaveURL(/busca=/)
  await page.getByRole("combobox", { name: "Situação" }).click()
  await page.getByRole("option", { name: "Inativos" }).click()
  await expect(page).toHaveURL(/ativo=false/)
  await expect(page.getByRole("link", { name: "Produto Inativo" })).toBeVisible()
  await page.reload()
  await expect(page.getByRole("link", { name: "Produto Inativo" })).toBeVisible()
})

for (const lista of [
  { rota: "insumos", nome: "insumo", rf: "RF-101" },
  { rota: "receitas", nome: "receita", rf: "RF-201" },
  { rota: "produtos", nome: "produto", rf: "RF-203" },
  { rota: "clientes", nome: "cliente", rf: "RF-701" },
]) {
  test(`${lista.rf}: ${lista.rota} restaura filtro, limpa vazio e volta no histórico`, async ({ page }) => {
    await cadastrarPelaTela(page)
    await page.goto(`/${lista.rota}?busca=NomeInexistente&ativo=todos`)
    const busca = page.getByRole(lista.rota === "clientes" ? "searchbox" : "textbox", { name: `Buscar ${lista.nome}` })
    await expect(busca).toHaveValue("NomeInexistente")
    await expect(page.getByRole("button", { name: "Limpar filtros" })).toBeVisible()
    await page.reload()
    await expect(busca).toHaveValue("NomeInexistente")
    await page.getByRole("button", { name: "Limpar filtros" }).click()
    await expect(page).toHaveURL(new RegExp(`/${lista.rota}$`))
    await page.goBack()
    await expect(busca).toHaveValue("NomeInexistente")
  })
}
