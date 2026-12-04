import "dotenv/config"

import { prisma } from "../lib/prisma"
import { derivarAlergenicosDoProduto } from "../lib/services/alergenicos"
import { recalcularProdutoNutricional, recalcularReceitaNutricional } from "../lib/services/nutricao"
import { ehBancoLocal, SENHA_DE_DESENVOLVIMENTO } from "./seed-demo/apoio"
import { semearCatalogoGeral, type ConfiguracaoSeedDemo } from "./seed-demo/geral"
import { semearCatalogoFit } from "./seed-da-gabs/catalogo"
import {
  COR_PRIMARIA,
  DESCRICAO,
  EMAIL,
  FORNECEDORES,
  FORNECEDOR_PRINCIPAL,
  LOGO_URL,
  MARCA,
  NEGOCIO,
  NOME_DA_TITULAR,
  SLUG,
} from "./seed-da-gabs/dados"
import {
  semearClientesFit,
  semearEstoqueDeProdutosFit,
  semearPedidosFit,
  semearPerfisNutricionaisFit,
} from "./seed-da-gabs/pedidos"

const CONFIGURACAO: ConfiguracaoSeedDemo = {
  email: EMAIL,
  nomeDoUsuario: NOME_DA_TITULAR,
  negocio: NEGOCIO,
  slug: SLUG,
  tipoOperacao: "MARMITA_FIT",
  fornecedorPrincipal: FORNECEDOR_PRINCIPAL,
  fornecedores: FORNECEDORES,
  marcaDoSeed: MARCA,
}

async function aplicarMarca(tenantId: string) {
  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      descricao: DESCRICAO,
      corPrimaria: COR_PRIMARIA,
      logoUrl: LOGO_URL,
      logoChave: null,
      telefone: "+5511990000300",
      whatsapp: "+5511990000300",
      chavePix: "dagabs@pratio.local",
      pixNomeRecebedor: "Gabriela Da Gabs",
      pixCidadeRecebedor: "São Paulo",
      aceitaRetirada: true,
      aceitaEntrega: true,
      taxaEntregaPadraoCentavos: 900,
      pedidoMinimoCentavos: 3000,
      horarioCorte: "18:00",
      antecedenciaMinimaHoras: 12,
    },
  })
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("O seed não deve ser executado em produção.")
  }
  if (!ehBancoLocal(process.env.DATABASE_URL) && process.env.CONFIRMAR_SEED_NAO_LOCAL !== SLUG) {
    throw new Error(
      `DATABASE_URL não aponta para localhost. Para semear um banco remoto, confirme com CONFIRMAR_SEED_NAO_LOCAL=${SLUG}.`,
    )
  }

  const base = await semearCatalogoGeral(CONFIGURACAO)
  await aplicarMarca(base.tenantId)

  const fit = await semearCatalogoFit(base.tenantId, base.usuarioId)
  for (const receitaId of fit.receitas.values()) {
    await recalcularReceitaNutricional(base.tenantId, receitaId)
  }
  for (const produtoId of fit.produtos.values()) {
    await recalcularProdutoNutricional(base.tenantId, produtoId)
    await derivarAlergenicosDoProduto(base.tenantId, produtoId)
  }

  await semearEstoqueDeProdutosFit(base.tenantId, fit.produtos)
  const clientes = await semearClientesFit(base.tenantId)
  await semearPerfisNutricionaisFit(base.tenantId, clientes)
  const pedidos = await semearPedidosFit(base.tenantId, base.usuarioId, clientes, fit.produtos)

  const acesso = process.env.SEED_DEMO_SENHA
    ? `${EMAIL} (senha definida em SEED_DEMO_SENHA)`
    : `${EMAIL} / ${SENHA_DE_DESENVOLVIMENTO}`
  console.info(
    `Seed da Da Gabs: ${base.insumos} insumos gerais + ${fit.insumos} fit, ${base.receitas} receitas gerais + ${fit.receitas.size} fit, ${base.produtos} produtos gerais + ${fit.produtos.size} fit, ${base.clientes + clientes.size} clientes e ${base.pedidos + Object.keys(pedidos).length} pedidos. Acesso: ${acesso}`,
  )
}

main()
  .catch((erro: unknown) => {
    console.error(erro)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
