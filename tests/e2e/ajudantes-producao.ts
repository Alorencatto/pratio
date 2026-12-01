import { randomUUID } from "node:crypto"

import { Client } from "pg"

import { urlBancoDeTeste } from "../banco-de-teste"

const novoId = () => randomUUID().replaceAll("-", "").slice(0, 25)

/** Data de calendário de hoje no fuso de São Paulo (o do tenant recém-cadastrado). */
export function hojeEmSaoPaulo(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date())
}

export const PRODUTO_DE_PRODUCAO = "Pão E2E"
export const INSUMO_FARINHA = "Farinha E2E"
export const INSUMO_CAIXA = "Caixa E2E"

/**
 * Semeia no tenant do usuário o cenário da S6: um produto de 250 g de farinha (1 kg a R$ 5,00) e uma
 * caixa (10 un a R$ 15,00) por unidade, e um pedido confirmado de 8 unidades para hoje.
 * Necessidade: 2 kg de farinha (2 embalagens, R$ 10,00) e 8 caixas (1 embalagem, R$ 15,00).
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
    const produto = novoId()
    const cliente = novoId()
    const pedido = novoId()

    await client.query(
      `INSERT INTO insumos (id, "tenantId", nome, tipo, "unidadeBase", "embalagemQtde", "embalagemPrecoCentavos", "custoPorUnidadeBaseCentavos", "updatedAt")
       VALUES ($1, $2, $3, 'INGREDIENTE', 'G', 1000, 500, 0.5, NOW()), ($4, $2, $5, 'EMBALAGEM', 'UN', 10, 1500, 150, NOW())`,
      [farinha, tenantId, INSUMO_FARINHA, caixa, INSUMO_CAIXA],
    )
    await client.query(
      `INSERT INTO produtos (id, "tenantId", nome, tipo, "rotuloUnidadeVenda", "precoVendaCentavos", "custoTotalCentavos", "precoSugeridoCentavos", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'OUTRO', 'un', 1000, 275, 1000, NOW(), NOW())`,
      [produto, tenantId, PRODUTO_DE_PRODUCAO],
    )
    await client.query(
      `INSERT INTO produto_itens (id, "tenantId", "produtoId", "insumoId", quantidade, unidade, ordem)
       VALUES ($1, $2, $3, $4, 250, 'G', 0), ($5, $2, $3, $6, 1, 'UN', 1)`,
      [novoId(), tenantId, produto, farinha, novoId(), caixa],
    )
    await client.query(
      `INSERT INTO clientes (id, "tenantId", nome, telefone, "updatedAt") VALUES ($1, $2, 'Ana Lima E2E', '+5511999990001', NOW())`,
      [cliente, tenantId],
    )
    await client.query(
      `INSERT INTO pedidos (id, "tenantId", numero, "clienteId", status, "dataEntrega", "subtotalCentavos", "totalCentavos", "publicToken", "updatedAt")
       VALUES ($1, $2, 1, $3, 'CONFIRMADO', $4::date, 8000, 8000, $5, NOW())`,
      [pedido, tenantId, cliente, hojeEmSaoPaulo(), randomUUID()],
    )
    await client.query(
      `INSERT INTO pedido_itens (id, "tenantId", "pedidoId", "produtoId", "nomeSnapshot", quantidade, "precoUnitarioCentavos", "totalCentavos")
       VALUES ($1, $2, $3, $4, $5, 8, 1000, 8000)`,
      [novoId(), tenantId, pedido, produto, PRODUTO_DE_PRODUCAO],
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
