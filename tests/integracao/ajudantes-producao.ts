import { addDays, format } from "date-fns"

import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import type { DadosInsumo } from "@/lib/schemas/insumo"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import type { DadosProduto } from "@/lib/schemas/produto"
import type { DadosReceita } from "@/lib/schemas/receita"
import { criarCliente } from "@/lib/services/clientes"
import { criarInsumo } from "@/lib/services/insumos"
import { criarPedido } from "@/lib/services/pedidos"
import { criarProduto } from "@/lib/services/produtos"
import { criarReceita } from "@/lib/services/receitas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste } from "./ajudantes"

/** Data de calendário `n` dias depois de hoje (fuso de São Paulo, como o tenant de teste). */
export function diaDaquiA(n: number): ISODateString {
  const [a, m, d] = hojeNoFuso("America/Sao_Paulo").split("-").map(Number) as [number, number, number]
  return format(addDays(new Date(a, m - 1, d), n), "yyyy-MM-dd") as ISODateString
}

const insumoBase: DadosInsumo = {
  nome: "",
  tipo: "INGREDIENTE",
  categoriaId: null,
  unidadeEntrada: "G",
  embalagemQuantidade: 1000,
  embalagemPrecoCentavos: 500,
  fatorCorrecao: 1,
  fatorCoccao: 1,
  ativo: true,
}

/**
 * Cenário da S6: farinha (FC 1,2; 1 kg a R$ 5,00), embalagem "caixa" (10 un a R$ 15,00) e uma receita
 * de massa (100 g líquidos de farinha). O produto "Pão" leva 200 g diretos + a massa + 1 caixa, ou seja,
 * 320 g de farinha e 1 caixa por unidade (ADR 0014).
 */
export async function montarCenarioDeProducao(nome: string) {
  const { tenant, user } = await criarTenantDeTeste(nome)
  const farinhaId = await criarInsumo(tenant.id, user.id, { ...insumoBase, nome: "Farinha", fatorCorrecao: 1.2 })
  const caixaId = await criarInsumo(tenant.id, user.id, { ...insumoBase, nome: "Caixa", tipo: "EMBALAGEM", unidadeEntrada: "UN", embalagemQuantidade: 10, embalagemPrecoCentavos: 1500 })
  const receita: DadosReceita = {
    nome: "Massa",
    modoPreparo: "Misture até hidratar.",
    rendimentoQtde: 1,
    rendimentoUnidade: "UN",
    perdaPercent: 0,
    tempoPreparoMin: 15,
    ativo: true,
    itens: [{ insumoId: farinhaId, subReceitaId: null, quantidade: 100, unidade: "G", quantidadeEhBruta: false, ordem: 0 }],
  }
  const receitaId = await criarReceita(tenant.id, user.id, receita)
  const produto: DadosProduto = {
    nome: "Pão",
    tipo: "OUTRO",
    categoriaId: null,
    rotuloUnidadeVenda: "un",
    tempoPreparoMin: null,
    ativo: true,
    precoVendaCentavos: 1000,
    itens: [
      { insumoId: farinhaId, receitaId: null, quantidade: 200, unidade: "G", ordem: 0 },
      { insumoId: null, receitaId, quantidade: 1, unidade: "UN", ordem: 1 },
      { insumoId: caixaId, receitaId: null, quantidade: 1, unidade: "UN", ordem: 2 },
    ],
  }
  const produtoId = await criarProduto(tenant.id, user.id, produto)
  const cliente = await criarCliente(tenant.id, { nome: "Ana Lima", telefone: "+5511999990001" })
  const ator = { userId: user.id, papel: "DONO" as const }

  async function pedido(dias: number, quantidade: number, status: StatusPedido) {
    const criado = await criarPedido(
      tenant.id,
      ator,
      esquemaCriarPedido.parse({ clienteId: cliente.id, itens: [{ produtoId, quantidade }], tipoEntrega: "RETIRADA", dataEntrega: diaDaquiA(dias), taxaEntregaCentavos: 0 }),
    )
    if (status !== "PENDENTE") await prismaDoTenant(tenant.id).pedido.update({ where: { id: criado.id }, data: { status } })
    return criado
  }

  return { tenant, user, ator, farinhaId, caixaId, receitaId, produtoId, cliente, pedido }
}
