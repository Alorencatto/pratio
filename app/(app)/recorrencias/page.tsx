import { Suspense } from "react"
import { redirect } from "next/navigation"
import { Link } from "@astryxdesign/core/Link"
import { VStack } from "@astryxdesign/core/VStack"
import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { PainelRecorrencias } from "@/components/recorrencias/painel-recorrencias"
import { daDataDoBanco, hojeNoFuso } from "@/lib/domain/datas"
import { formatarInstanteNoFuso, textoDoPrazoDeCriacao } from "@/lib/domain/recorrencia"
import { ultimoResultadoDaRecorrencia } from "@/lib/domain/resultado-recorrencia"
import { moduloRecorrencia, PAPEIS_RECORRENCIA } from "@/lib/services/recorrencias"
import { CRON_RECORRENCIAS, ultimasExecucoesCron } from "@/lib/services/plataforma/execucoes-cron"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

type Filtros = { cliente?: string; situacao?: string; cursor?: string }
export default function Pagina({ searchParams }: { searchParams: Promise<Filtros> }) {
  return <Suspense fallback={<EsqueletoDeLista />}><Conteudo searchParams={searchParams} /></Suspense>
}

function textoDoCron(execucoes: { resultado: string; gerados: number | null; createdAt: Date }[], timezone: string) {
  const ultima = execucoes[0]
  if (!ultima) return "A geração automática ainda não registrou nenhuma execução."
  const quando = formatarInstanteNoFuso(ultima.createdAt, timezone)
  if (ultima.resultado === "NAO_AUTORIZADO") return `Última chamada da geração automática em ${quando.data} às ${quando.hora} foi recusada por falta de autorização.`
  if (ultima.resultado === "FALHA") return `A geração automática falhou em ${quando.data} às ${quando.hora}. Os pedidos pendentes serão tentados de novo na próxima execução, se o prazo ainda estiver aberto.`
  return `Última geração automática em ${quando.data} às ${quando.hora}: ${ultima.gerados ?? 0} pedido${ultima.gerados === 1 ? "" : "s"} gerado${ultima.gerados === 1 ? "" : "s"}.`
}

async function Conteudo({ searchParams }: { searchParams: Promise<Filtros> }) {
  const sessao = await exigirContextoDoTenantNaPagina()
  if (!PAPEIS_RECORRENCIA.some(papel => papel === sessao.papel)) redirect("/hoje")
  const db = prismaDoTenant(sessao.tenantId)
  if (!await moduloRecorrencia(db)) redirect("/hoje")
  const filtros = await searchParams
  const situacao = filtros.situacao
  const [registros, clientes, produtos, tenant, execucoes] = await Promise.all([
    db.assinaturaCliente.findMany({
      where: {
        ...(filtros.cliente ? { clienteId: filtros.cliente } : {}),
        ...(filtros.cursor ? { id: { gt: filtros.cursor } } : {}),
        ...(situacao === "ativas" ? { ativa: true, encerradaEm: null } : {}),
        ...(situacao === "pausadas" ? { ativa: false, encerradaEm: null } : {}),
        ...(situacao === "encerradas" ? { encerradaEm: { not: null } } : {}),
      },
      orderBy: { id: "asc" }, take: LIMITE_PADRAO_LISTA + 1,
      include: { itens: { select: { produtoId: true, quantidade: true } }, cliente: { select: { nome: true } } },
    }),
    db.cliente.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: {
      id: true, nome: true, enderecos: { select: { id: true, apelido: true, logradouro: true, numero: true } },
    } }),
    db.produto.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    db.tenant.findUniqueOrThrow({ where: { id: sessao.tenantId }, select: { timezone: true, horarioCorte: true, antecedenciaMinimaHoras: true } }),
    ultimasExecucoesCron(CRON_RECORRENCIAS),
  ])
  const pagina = registros.slice(0, LIMITE_PADRAO_LISTA)
  const linhas = await Promise.all(pagina.map(async r => {
    const historico = (await db.auditLog.findMany({ where: { entidade: "AssinaturaCliente", entidadeId: r.id,
      acao: { in: ["GERADO", "NAO_GERADO", "PULAR", "PRAZO_EXPIRADO", "BLOQUEADO"] } },
      orderBy: { createdAt: "desc" }, select: { id: true, acao: true, depois: true }, take: 15,
    })).map(e => {
      const dados = e.depois as { data?: string; pedidoId?: string; motivo?: string; omitidos?: string[] } | null
      return { id: e.id, acao: e.acao, ...dados }
    })
    const proxima = r.proximaGeracaoEm && daDataDoBanco(r.proximaGeracaoEm)
    return {
      id: r.id, cliente: r.cliente.nome, ativa: r.ativa, encerrada: Boolean(r.encerradaEm),
      proxima,
      prazoCriacao: proxima && r.ativa ? textoDoPrazoDeCriacao(proxima, tenant) : null,
      ultimoResultado: ultimoResultadoDaRecorrencia(historico),
      dados: { nome: r.nome, clienteId: r.clienteId, frequencia: r.frequencia, diasSemana: r.diasSemana,
        inicio: daDataDoBanco(r.inicioEm), fim: r.fimEm && daDataDoBanco(r.fimEm), tipoEntrega: r.tipoEntrega,
        enderecoId: r.enderecoId, janelaInicio: r.janelaInicio, janelaFim: r.janelaFim, itens: r.itens },
      historico,
    }
  }))
  const query = new URLSearchParams()
  if (filtros.cliente) query.set("cliente", filtros.cliente)
  if (situacao) query.set("situacao", situacao)
  const anteriores = "/recorrencias?" + query
  query.set("cursor", pagina.at(-1)?.id ?? "")
  return <VStack gap={4}>
    <PainelRecorrencias linhas={linhas} clientes={clientes} produtos={produtos} hoje={hojeNoFuso(tenant.timezone)}
      cliente={filtros.cliente ?? ""} situacao={situacao ?? ""} cron={textoDoCron(execucoes, tenant.timezone)} />
    {filtros.cursor && <Link href={anteriores}>Voltar à primeira página</Link>}
    {registros.length > LIMITE_PADRAO_LISTA && <Link href={"/recorrencias?" + query}>Próxima página</Link>}
  </VStack>
}
