import "dotenv/config"

import { prisma } from "../lib/prisma"
import { semearInsumos, semearProdutos, semearReceitas, semearCliente } from "./seed-cliente-demo/catalogo"
import { semearCardapio, semearPedidos } from "./seed-cliente-demo/pedidos"
import { EMAIL_TITULAR } from "./seed-cliente-demo/dados"

async function exigirTenantDoTitular() {
  const usuario = await prisma.user.findUnique({
    where: { email: EMAIL_TITULAR },
    select: {
      id: true,
      memberships: {
        where: { ativo: true, papel: "DONO" },
        select: { tenantId: true, tenant: { select: { slug: true, timezone: true, aceitaRetirada: true, pedidoMinimoCentavos: true } } },
      },
    },
  })
  if (!usuario) throw new Error(`Não encontrei o usuário ${EMAIL_TITULAR}.`)
  if (usuario.memberships.length !== 1) {
    throw new Error(`Esperava um único negócio ativo com ${EMAIL_TITULAR} como Dono; encontrei ${usuario.memberships.length}.`)
  }
  const membership = usuario.memberships[0]!
  return { userId: usuario.id, tenantId: membership.tenantId, tenant: membership.tenant }
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("O seed de demonstração não pode rodar em produção.")
  if (process.env.CONFIRMAR_SEED_CLIENTE !== EMAIL_TITULAR) {
    throw new Error(`Para gravar dados, execute com CONFIRMAR_SEED_CLIENTE=${EMAIL_TITULAR}.`)
  }

  const titular = await exigirTenantDoTitular()
  const insumos = await semearInsumos(titular.tenantId)
  const receitas = await semearReceitas(titular.tenantId, titular.userId, insumos)
  const produtos = await semearProdutos(titular.tenantId, titular.userId, insumos, receitas)
  const cliente = await semearCliente(titular.tenantId)
  const cardapio = await semearCardapio(titular.tenantId, titular.userId, titular.tenant.timezone, produtos)
  const pedidos = await semearPedidos(titular.tenantId, titular.userId, cliente.id, produtos)

  console.info("Seed de demonstração concluído.")
  console.info(`Negócio: ${titular.tenant.slug} (${titular.tenantId})`)
  console.info(`Insumos: ${insumos.size} · Receitas: 2 · Produtos: ${produtos.size} · Cliente de teste: 1`)
  console.info(`Cardápio: ${cardapio.id} (${cardapio.publicado ? "publicado" : "rascunho"}) · Pedidos: ${Object.keys(pedidos).length}`)
  if (!titular.tenant.aceitaRetirada) console.info("A conta está com retirada desativada; os pedidos de demonstração ainda são manuais.")
  if (titular.tenant.pedidoMinimoCentavos > 0) console.info(`Pedido mínimo atual: ${titular.tenant.pedidoMinimoCentavos} centavos.`)
}

main()
  .catch((erro: unknown) => {
    console.error(erro)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
