import { randomUUID } from "node:crypto"

import { Client } from "pg"

import { urlBancoDeTeste } from "../banco-de-teste"

const novoId = () => randomUUID().replaceAll("-", "").slice(0, 25)

export const PRODUTO_DE_PRODUCAO = "Pão E2E"
export const INSUMO_FARINHA = "Farinha E2E"
export const INSUMO_CAIXA = "Caixa E2E"
export const RECEITA_MASSA = "Massa E2E"
export const RECEITA_COBERTURA = "Cobertura E2E"
export const MODO_PREPARO_MASSA = "Misture a farinha e deixe descansar."
export const MODO_PREPARO_COBERTURA = "Bata a cobertura até ficar lisa."
export const TEMPO_PREPARO_MASSA = 40
export const TEMPO_PREPARO_COBERTURA = 10

/**
 * Semeia no tenant do usuário só o catálogo do cenário da S6: farinha (1 kg a R$ 5,00), caixa (10 un a
 * R$ 15,00) e o produto "Pão E2E" com 250 g de farinha e 1 caixa por unidade — a farinha entra direto
 * (100 g), pela receita "Massa E2E" (100 g) e pela sub-receita "Cobertura E2E" (50 g), com modo e tempo
 * de preparo preenchidos (#194). Os pedidos são criados pela tela de pedidos, para exercitar o fluxo real.
 */
export async function semearProducao(email: string) {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    const membro = await client.query<{ tenantId: string }>(
      `SELECT m."tenantId" FROM memberships m JOIN users u ON u.id = m."userId" WHERE u.email = $1 LIMIT 1`,
      [email],
    )
    const tenantId = membro.rows[0]?.tenantId
    if (!tenantId) throw new Error("Tenant do usuário de teste não encontrado.")

    const farinha = novoId()
    const caixa = novoId()
    const massa = novoId()
    const cobertura = novoId()
    const produto = novoId()

    await client.query(
      `INSERT INTO insumos (id, "tenantId", nome, tipo, "unidadeBase", "embalagemQtde", "embalagemPrecoCentavos", "custoPorUnidadeBaseCentavos", "updatedAt")
       VALUES ($1, $2, $3, 'INGREDIENTE', 'G', 1000, 500, 0.5, NOW()), ($4, $2, $5, 'EMBALAGEM', 'UN', 10, 1500, 150, NOW())`,
      [farinha, tenantId, INSUMO_FARINHA, caixa, INSUMO_CAIXA],
    )
    await client.query(
      `INSERT INTO receitas (id, "tenantId", nome, "modoPreparo", "rendimentoQtde", "rendimentoUnidade", "perdaPercent", "tempoPreparoMin", ativo, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, 1, 'UN', 0, $5, true, NOW(), NOW()), ($6, $2, $7, $8, 1, 'UN', 0, $9, true, NOW(), NOW())`,
      [
        massa,
        tenantId,
        RECEITA_MASSA,
        MODO_PREPARO_MASSA,
        TEMPO_PREPARO_MASSA,
        cobertura,
        RECEITA_COBERTURA,
        MODO_PREPARO_COBERTURA,
        TEMPO_PREPARO_COBERTURA,
      ],
    )
    await client.query(
      `INSERT INTO receita_itens (id, "tenantId", "receitaId", "insumoId", "subReceitaId", quantidade, unidade, "quantidadeEhBruta", ordem)
       VALUES ($1, $2, $3, $4, NULL, 100, 'G', true, 0), ($5, $2, $3, NULL, $6, 1, 'UN', true, 1), ($7, $2, $6, $4, NULL, 50, 'G', true, 0)`,
      [novoId(), tenantId, massa, farinha, novoId(), cobertura, novoId()],
    )
    await client.query(
      `INSERT INTO produtos (id, "tenantId", nome, tipo, "rotuloUnidadeVenda", "precoVendaCentavos", "custoTotalCentavos", "precoSugeridoCentavos", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'OUTRO', 'un', 1000, 275, 1000, NOW(), NOW())`,
      [produto, tenantId, PRODUTO_DE_PRODUCAO],
    )
    await client.query(
      `INSERT INTO produto_itens (id, "tenantId", "produtoId", "insumoId", "receitaId", quantidade, unidade, ordem)
       VALUES ($1, $2, $3, $4, NULL, 100, 'G', 0), ($5, $2, $3, NULL, $6, 1, 'UN', 1), ($7, $2, $3, $8, NULL, 1, 'UN', 2)`,
      [novoId(), tenantId, produto, farinha, novoId(), massa, novoId(), caixa],
    )
    return { tenantId }
  } finally {
    await client.end()
  }
}

/** Troca o papel do usuário no próprio tenant (ex.: para exercitar a visão da Cozinha, sem custos). */
export async function definirPapel(email: string, papel: "DONO" | "GERENTE" | "COZINHA" | "ATENDENTE" | "ENTREGADOR") {
  const client = new Client({ connectionString: urlBancoDeTeste() })
  await client.connect()
  try {
    await client.query(
      `UPDATE memberships SET papel = $2 WHERE "userId" = (SELECT id FROM users WHERE email = $1)`,
      [email, papel],
    )
  } finally {
    await client.end()
  }
}
