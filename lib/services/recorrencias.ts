import { z } from "zod"
import { daDataDoBanco, ehDataValida, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { avisoDePrazoPerdido, prazoDaOcorrencia, primeiraOcorrenciaGeravel, proximaDataRecorrente, type NegocioDaRecorrencia } from "@/lib/domain/recorrencia"
import { conflito, naoEncontrado, semPermissao } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const PAPEIS_RECORRENCIA = ["DONO", "GERENTE", "ATENDENTE"] as const
const data = z.string().refine(ehDataValida, "Informe uma data válida.")
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
export const formularioRecorrencia = z.object({
  nome: z.string().trim().min(1).max(120),
  clienteId: z.string().min(1),
  frequencia: z.enum(["SEMANAL", "QUINZENAL", "MENSAL"]),
  diasSemana: z.array(z.number().int().min(0).max(6)).max(7),
  inicio: data,
  fim: data.nullable(),
  tipoEntrega: z.enum(["RETIRADA", "ENTREGA"]),
  enderecoId: z.string().min(1).nullable(),
  janelaInicio: hora.nullable(),
  janelaFim: hora.nullable(),
  itens: z.array(z.object({ produtoId: z.string().min(1), quantidade: z.number().int().min(1).max(999) })).min(1).max(50),
}).refine(d => d.frequencia === "MENSAL" || d.diasSemana.length > 0, "Selecione os dias da semana.")
  .refine(d => !d.fim || d.fim >= d.inicio, "O fim deve ser igual ou posterior ao início.")
  .refine(d => d.tipoEntrega === "RETIRADA" || d.enderecoId, "Selecione um endereço.")
  .refine(d => (!d.janelaInicio && !d.janelaFim) || (d.janelaInicio && d.janelaFim && d.janelaInicio < d.janelaFim), "Informe uma janela válida.")
  .refine(d => new Set(d.itens.map(i => i.produtoId)).size === d.itens.length, "Informe cada produto uma única vez.")

type Banco = Parameters<Parameters<ReturnType<typeof prismaDoTenant>["$transaction"]>[0]>[0]
type Regra = { inicioEm: Date; fimEm: Date | null; frequencia: "SEMANAL" | "QUINZENAL" | "MENSAL"; diasSemana: number[] }
export function calcularProxima(regra: Regra, depoisDe: string) {
  const iso = proximaDataRecorrente({ inicio: daDataDoBanco(regra.inicioEm), frequencia: regra.frequencia, diasSemana: regra.diasSemana, depoisDe })
  const proxima = paraDataDoBanco(iso as ISODateString)
  return regra.fimEm && proxima > regra.fimEm ? null : proxima
}

export function proximaGeracaoComPrazo(regra: Regra, depoisDe: string, negocio: NegocioDaRecorrencia, agora: Date) {
  const { data, perdida } = primeiraOcorrenciaGeravel({
    inicio: daDataDoBanco(regra.inicioEm),
    frequencia: regra.frequencia,
    diasSemana: regra.diasSemana,
    fim: regra.fimEm ? daDataDoBanco(regra.fimEm) : null,
  }, depoisDe, negocio, agora)
  return {
    proxima: data ? paraDataDoBanco(data as ISODateString) : null,
    aviso: perdida ? avisoDePrazoPerdido(perdida, data) : null,
  }
}

export async function moduloRecorrencia(db: Pick<ReturnType<typeof prismaDoTenant>, "tenantModulo">) {
  return Boolean(await db.tenantModulo.findFirst({ where: { modulo: "ASSINATURAS", ativo: true } }))
}

export async function travarRecorrencia(db: Banco, tenantId: string) {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"recorrencias:" + tenantId}))`
}

export const comandoRecorrencia = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("salvar"), id: z.string().optional(), dados: formularioRecorrencia }),
  z.object({ acao: z.enum(["pausar", "retomar", "encerrar", "cancelar"]), id: z.string() }),
  z.object({ acao: z.literal("pular"), id: z.string(), data }),
])

export async function alterarRecorrencia(tenantId: string, userId: string, comando: z.infer<typeof comandoRecorrencia>) {
  return prismaDoTenant(tenantId).$transaction(async db => {
    await travarRecorrencia(db, tenantId)
    if (!await moduloRecorrencia(db)) throw semPermissao()
    const atual = comando.id ? await db.assinaturaCliente.findFirst({ where: { id: comando.id } }) : null
    if (comando.id && !atual) throw naoEncontrado("Recorrência")
    if (atual?.encerradaEm) throw conflito("RECORRENCIA_ENCERRADA", "Esta recorrência já foi encerrada.")
    const tenant = await db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true, horarioCorte: true, antecedenciaMinimaHoras: true } })
    const hoje = hojeNoFuso(tenant.timezone)
    const agora = new Date()
    let aviso: string | null = null
    if (atual?.fimEm && daDataDoBanco(atual.fimEm) < hoje && comando.acao !== "salvar" &&
      comando.acao !== "encerrar" && comando.acao !== "cancelar") {
      throw conflito("VIGENCIA_ENCERRADA", "A vigência desta recorrência terminou.")
    }
    let id = atual?.id
    if (comando.acao === "salvar") {
      const { inicio, fim, itens, ...dados } = comando.dados
      await db.$queryRaw`SELECT id FROM clientes WHERE "tenantId" = ${tenantId} AND id = ${dados.clienteId} FOR UPDATE`
      const cliente = await db.cliente.findFirst({ where: { id: dados.clienteId, ativo: true } })
      if (!cliente) throw naoEncontrado("Cliente")
      if (dados.tipoEntrega === "ENTREGA" && !await db.clienteEndereco.findFirst({ where: { id: dados.enderecoId!, clienteId: cliente.id } })) throw naoEncontrado("Endereço")
      const produtos = await db.produto.count({ where: { id: { in: itens.map(i => i.produtoId) }, ativo: true } })
      if (produtos !== itens.length) throw conflito("PRODUTO_INATIVO", "Selecione produtos ativos.")
      const regra = { ...dados, enderecoId: dados.tipoEntrega === "ENTREGA" ? dados.enderecoId : null, inicioEm: paraDataDoBanco(inicio as ISODateString), fimEm: fim ? paraDataDoBanco(fim as ISODateString) : null }
      if (fim && fim <= hoje) throw conflito("VIGENCIA_ENCERRADA", "Escolha uma data final futura.")
      const mesmaAgenda = atual && daDataDoBanco(atual.inicioEm) === inicio && atual.frequencia === regra.frequencia &&
        JSON.stringify([...atual.diasSemana].sort()) === JSON.stringify([...regra.diasSemana].sort())
      const proximaExistente = mesmaAgenda ? atual.proximaGeracaoEm : null
      const candidata = proximaExistente && (!regra.fimEm || proximaExistente <= regra.fimEm) ? proximaExistente : null
      const candidataAberta = Boolean(candidata && prazoDaOcorrencia(daDataDoBanco(candidata), tenant) >= agora)
      const agenda = proximaGeracaoComPrazo(regra, hoje, tenant, agora)
      const proxima = candidataAberta ? candidata : agenda.proxima
      aviso = atual?.ativa === false || candidataAberta ? null : agenda.aviso
      const registro = { ...regra, proximaGeracaoEm: atual?.ativa === false ? null : proxima }
      if (atual) {
        await db.assinaturaCliente.update({ where: { id: atual.id }, data: registro })
        await db.assinaturaClienteItem.deleteMany({ where: { assinaturaId: atual.id } })
      } else {
        id = (await db.assinaturaCliente.create({ data: { tenantId, ...registro } })).id
      }
      await db.assinaturaClienteItem.createMany({ data: itens.map(i => ({ ...i, tenantId, assinaturaId: id! })) })
    } else if (atual) {
      const terminar = comando.acao === "encerrar" || comando.acao === "cancelar"
      const proxima = atual.proximaGeracaoEm
      if (comando.acao === "pular" && (!atual.ativa || !proxima || daDataDoBanco(proxima) !== comando.data)) {
        throw conflito("OCORRENCIA_ALTERADA", "A próxima ocorrência mudou. Atualize a página.")
      }
      if (comando.acao === "retomar") {
        const agenda = proximaGeracaoComPrazo(atual, hoje, tenant, agora)
        aviso = agenda.aviso
        await db.assinaturaCliente.update({ where: { id: atual.id }, data: { ativa: true, proximaGeracaoEm: agenda.proxima } })
      } else {
        await db.assinaturaCliente.update({ where: { id: atual.id }, data:
          comando.acao === "pular" ? { proximaGeracaoEm: calcularProxima(atual, comando.data) } :
          { ativa: false, proximaGeracaoEm: null, ...(terminar ? { encerradaEm: new Date() } : {}) },
        })
      }
    }
    await db.auditLog.create({ data: { tenantId, userId, entidade: "AssinaturaCliente", entidadeId: id!, acao: comando.acao.toUpperCase(), ...(comando.acao === "pular" ? { depois: { data: comando.data } } : {}) } })
    return { id, aviso }
  })
}
