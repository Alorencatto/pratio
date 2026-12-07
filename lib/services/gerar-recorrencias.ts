import { motivoParaNaoGerar } from "@/lib/domain/agenda"
import { prazoLimite } from "@/lib/domain/cardapio"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"
import type { Prisma } from "@/lib/generated/prisma/client"
import { ErroDeNegocio } from "@/lib/http/erros"
import { criarPedidoNaTransacao, travarCapacidade } from "@/lib/services/pedidos"
import { calcularProxima, moduloRecorrencia, travarRecorrencia } from "@/lib/services/recorrencias"
import { exigirCriacaoNoPlano, travarCriacaoNoPlano } from "@/lib/services/uso-do-plano"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function gerarRecorrencia(tenantId: string, id: string, agora: Date) {
  return prismaDoTenant(tenantId).$transaction(async db => {
    await travarRecorrencia(db, tenantId)
    if (!await moduloRecorrencia(db)) return false
    const regra = await db.assinaturaCliente.findFirst({ where: { id, encerradaEm: null } })
    if (!regra) return false
    const tenant = await db.tenant.findUniqueOrThrow({ where: { id: tenantId } })
    const hoje = hojeNoFuso(tenant.timezone, agora)
    const registrar = (acao: string, depois: Prisma.InputJsonObject) => db.auditLog.create({
      data: { tenantId, entidade: "AssinaturaCliente", entidadeId: id, acao, depois },
    })
    if (regra.fimEm && daDataDoBanco(regra.fimEm) < hoje) {
      await db.assinaturaCliente.update({ where: { id }, data: { ativa: false, proximaGeracaoEm: null, encerradaEm: agora } })
      await registrar("ENCERRAR", { motivo: "Fim da vigência" })
      return false
    }
    if (!regra.ativa || !regra.proximaGeracaoEm) return false
    const avancar = (depois: string) => db.assinaturaCliente.update({ where: { id }, data: { proximaGeracaoEm: calcularProxima(regra, depois) } })
    let data = daDataDoBanco(regra.proximaGeracaoEm)
    let limite = prazoLimite(data, tenant, { corteEm: null })
    while (data < hoje || limite < agora) {
      await registrar("PRAZO_EXPIRADO", { data, motivo: "O prazo para gerar o pedido passou." })
      const atualizada = await avancar(data < hoje ? somarDias(hoje, -1) : data)
      if (!atualizada.proximaGeracaoEm) return false
      data = daDataDoBanco(atualizada.proximaGeracaoEm)
      limite = prazoLimite(data, tenant, { corteEm: null })
    }
    if (limite > new Date(agora.getTime() + 24 * 60 * 60 * 1000)) return false
    const chave = `recorrencia:${id}:${data}`
    const encerrada = await db.auditLog.findFirst({
      where: { entidade: "AssinaturaCliente", entidadeId: id, acao: { in: ["PULAR", "GERADO", "NAO_GERADO", "PRAZO_EXPIRADO"] },
        depois: { path: ["data"], equals: data } },
    })
    if (encerrada || await db.pedido.findFirst({ where: { chaveIdempotencia: chave } })) {
      await avancar(data)
      return false
    }
    await travarCriacaoNoPlano(db, tenantId)
    try {
      await exigirCriacaoNoPlano(db, tenantId, "pedidos", agora)
    } catch (erro) {
      if (!(erro instanceof ErroDeNegocio) || !["LIMITE_DE_PEDIDOS", "NEGOCIO_INDISPONIVEL"].includes(erro.code)) throw erro
      const aviso = await db.auditLog.findFirst({ where: { entidade: "AssinaturaCliente", entidadeId: id, acao: "BLOQUEADO", depois: { path: ["data"], equals: data } } })
      if (!aviso) await registrar("BLOQUEADO", { data, motivo: erro.message })
      return false
    }
    const clientes = await db.$queryRaw<{ id: string }[]>`SELECT id FROM clientes WHERE "tenantId" = ${tenantId} AND id = ${regra.clienteId} AND ativo FOR UPDATE`
    const endereco = regra.enderecoId && regra.tipoEntrega === "ENTREGA"
      ? await db.clienteEndereco.findFirst({ where: { id: regra.enderecoId, clienteId: regra.clienteId } })
      : null
    if (!clientes.length || (regra.tipoEntrega === "ENTREGA" && !endereco)) {
      await registrar("NAO_GERADO", { data, motivo: "Cliente ou endereço indisponível." })
      await avancar(data)
      return false
    }
    const referencias = await db.assinaturaClienteItem.findMany({ where: { assinaturaId: id } })
    const tx = db as unknown as Prisma.TransactionClient
    await travarCapacidade(tx, tenantId, data, referencias.map(i => i.produtoId))
    const produtos = await db.produto.findMany({
      where: { id: { in: referencias.map(i => i.produtoId) } },
      select: { id: true, nome: true, ativo: true, capacidadeDiaria: true },
    })
    const porId = new Map(produtos.map(produto => [produto.id, produto]))
    const disponiveis = []
    const omitidos = []
    for (const item of referencias) {
      const produto = porId.get(item.produtoId)
      if (!produto) continue
      const capacidade = produto.capacidadeDiaria
      const reserva = capacidade === null ? 0 : (await db.pedidoItem.aggregate({
        where: { produtoId: item.produtoId, pedido: { tenantId, dataEntrega: paraDataDoBanco(data), status: { not: "CANCELADO" } } },
        _sum: { quantidade: true },
      }))._sum.quantidade ?? 0
      if (!produto.ativo || (capacidade !== null && reserva + item.quantidade > capacidade)) omitidos.push(produto.nome)
      else disponiveis.push({ produtoId: item.produtoId, quantidade: item.quantidade })
    }
    const unidades = disponiveis.reduce((soma, item) => soma + item.quantidade, 0)
    const bloqueios = await db.bloqueioAgenda.findMany()
    const pedidosDoDia = await db.pedido.count({ where: { dataEntrega: paraDataDoBanco(data), status: { not: "CANCELADO" } } })
    const unidadesDoDia = (await db.pedidoItem.aggregate({
      where: { pedido: { dataEntrega: paraDataDoBanco(data), status: { not: "CANCELADO" } } },
      _sum: { quantidade: true },
    }))._sum.quantidade ?? 0
    const motivoAgenda = disponiveis.length ? motivoParaNaoGerar(data as ISODateString, { pedidos: pedidosDoDia, unidades: unidadesDoDia, produtos: [] }, unidades, {
      timezone: tenant.timezone,
      horarioCorte: tenant.horarioCorte,
      antecedenciaMinimaHoras: tenant.antecedenciaMinimaHoras,
      diasFuncionamento: tenant.diasFuncionamento?.length ? tenant.diasFuncionamento : [0, 1, 2, 3, 4, 5, 6],
      capacidadePedidosDia: tenant.capacidadePedidosDia ?? null,
      capacidadeUnidadesDia: tenant.capacidadeUnidadesDia ?? null,
    }, bloqueios.map((bloqueio) => ({ inicio: daDataDoBanco(bloqueio.inicio), fim: daDataDoBanco(bloqueio.fim), motivo: bloqueio.motivo }))) : null
    if (motivoAgenda) {
      await registrar("NAO_GERADO", { data, motivo: motivoAgenda, omitidos })
      await avancar(data)
      return false
    }
    const pedido = disponiveis.length ? await criarPedidoNaTransacao(tx, tenantId, { userId: null, papel: "ATENDENTE" }, {
      clienteId: regra.clienteId, itens: disponiveis, confirmarAoCriar: false, dataEntrega: data,
      tipoEntrega: regra.tipoEntrega, janelaInicio: regra.janelaInicio ?? undefined, janelaFim: regra.janelaFim ?? undefined,
      taxaEntregaCentavos: endereco ? tenant.taxaEntregaPadraoCentavos : 0,
      enderecoEntrega: endereco ? { logradouro: endereco.logradouro, bairro: endereco.bairro, cidade: endereco.cidade, uf: endereco.uf,
        numero: endereco.numero ?? undefined, cep: endereco.cep ?? undefined, complemento: endereco.complemento ?? undefined, referencia: endereco.referencia ?? undefined } : undefined,
    }, { clienteId: regra.clienteId, confirmar: false }, { assinaturaId: id, canal: "ASSINATURA", chaveIdempotencia: chave }) : null
    await registrar(pedido ? "GERADO" : "NAO_GERADO", { data, pedidoId: pedido?.id ?? null, omitidos })
    await avancar(data)
    return Boolean(pedido)
  })
}
