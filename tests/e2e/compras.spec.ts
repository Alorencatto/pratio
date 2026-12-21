import { expect, test } from "@playwright/test"
import { Client } from "pg"

import { urlBancoDeTeste } from "../banco-de-teste"
import { cadastrarPelaTela, garantirNavegacaoVisivel } from "./ajudantes"
import { definirPapel } from "./ajudantes-producao"

async function semearComparativo(email: string) {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    const membro = await client.query<{ tenantId: string }>(
      `SELECT m."tenantId" FROM memberships m JOIN users u ON u.id = m."userId" WHERE u.email = $1 LIMIT 1`,
      [email],
    )
    const tenantId = membro.rows[0]!.tenantId
    const insumoId = `insumo-e2e-${Date.now()}`
    await client.query(
      `INSERT INTO insumos (id, "tenantId", nome, tipo, "unidadeBase", "embalagemQtde", "embalagemPrecoCentavos", "custoPorUnidadeBaseCentavos", "fatorCorrecao", "fatorCoccao", "baseNutricional", ativo, "createdAt", "updatedAt")
       VALUES ($1, $2, 'Farinha de trigo', 'INGREDIENTE', 'G', 1000, 890, 0.89, 1, 1, 'CRU', true, NOW(), NOW())`,
      [insumoId, tenantId],
    )

    const mercados = [
      ["PAGUE_MENOS", "Super Pague Menos", "pm-farinha", 790],
      ["SAO_VICENTE", "São Vicente", "sv-farinha", 850],
      ["TENDA", "Tenda Atacado", "td-farinha", 720],
    ] as const

    for (const [codigo, nome, sku, preco] of mercados) {
      const fonteId = `fonte-${codigo.toLowerCase()}`
      await client.query(
        `INSERT INTO mercados_fonte (id, codigo, nome, cidade, uf, endereco, cep, "urlBase", "ultimaColetaOkEm", "createdAt", "updatedAt")
         VALUES ($1, $2::"CodigoMercadoSalto", $3, 'Salto', 'SP', 'Salto/SP', '13300-000', 'https://exemplo.local', NOW(), NOW(), NOW())
         ON CONFLICT (codigo) DO UPDATE SET nome = EXCLUDED.nome, "ultimaColetaOkEm" = NOW()`,
        [fonteId, codigo, nome],
      )
      const fonte = await client.query<{ id: string }>(`SELECT id FROM mercados_fonte WHERE codigo = $1::"CodigoMercadoSalto"`, [codigo])
      const idFonte = fonte.rows[0]!.id
      const produtoId = `produto-${sku}`
      await client.query(
        `INSERT INTO produtos_mercado (id, "fonteId", "codigoExterno", nome, "nomeNormalizado", url, "tamanhoTexto", "quantidadeBase", "unidadeBase", comparavel, "precoCentavos", "coletadoEm", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 'Farinha de trigo 1kg', 'FARINHA DE TRIGO 1KG', 'https://exemplo.local/farinha', '1kg', 1000, 'G', true, $4, NOW(), NOW(), NOW())
         ON CONFLICT ("fonteId", "codigoExterno") DO UPDATE SET "precoCentavos" = EXCLUDED."precoCentavos"`,
        [produtoId, idFonte, sku, preco],
      )
      const produto = await client.query<{ id: string }>(
        `SELECT id FROM produtos_mercado WHERE "fonteId" = $1 AND "codigoExterno" = $2`,
        [idFonte, sku],
      )
      await client.query(
        `INSERT INTO ligacoes_insumo_mercado (id, "tenantId", "insumoId", "fonteId", "produtoId", status, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, 'CONFIRMADO', NOW(), NOW())`,
        [`lig-${sku}-${tenantId.slice(-6)}`, tenantId, insumoId, idFonte, produto.rows[0]!.id],
      )
    }
  } finally {
    await client.end()
  }
}

test.describe("Monitor de preços (#224)", () => {
  test("liga o insumo, mostra os três preços e destaca o menor", async ({ page }) => {
    const usuario = await cadastrarPelaTela(page)
    await semearComparativo(usuario.email)
    await garantirNavegacaoVisivel(page)
    await page.getByRole("link", { name: "Compras" }).click()
    await expect(page).toHaveURL(/\/compras$/)
    await expect(page.getByRole("heading", { name: "Compras" })).toBeVisible()
    await expect(page.getByRole("cell", { name: "Farinha de trigo" })).toBeVisible()
    await expect(page.getByText("Farinha de trigo 1kg")).toBeVisible()
    await expect(page.getByText("menor").first()).toBeVisible()
    await expect(page.getByText(/R\$\s?7,20/).first()).toBeVisible()

    const campoMarca = page.getByLabel("Marca")
    await campoMarca.fill("Marca Inexistente")
    await campoMarca.press("Enter")
    await expect(page.getByText("Nenhuma oferta compatível encontrada para o filtro informado.")).toBeVisible()

    await campoMarca.fill("")
    await campoMarca.press("Enter")
    await expect(page.getByText("Farinha de trigo 1kg")).toBeVisible()
  })

  test("esconde Compras da Cozinha e redireciona a rota", async ({ page }) => {
    const usuario = await cadastrarPelaTela(page)
    await definirPapel(usuario.email, "COZINHA")
    await page.goto("/hoje")
    await expect(page.getByRole("link", { name: "Compras" })).toHaveCount(0)
    await page.goto("/compras")
    await expect(page).toHaveURL(/\/hoje$/)
  })
})
