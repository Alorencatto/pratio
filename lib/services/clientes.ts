import { Prisma } from "@/lib/generated/prisma/client"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosCliente } from "@/lib/schemas/cliente"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function listarClientes(tenantId: string, filtros: { busca?: string; cursor?: string; limite: number }) {
  const busca = filtros.busca?.replace(/\D/g, "")
  const linhas = await prismaDoTenant(tenantId).cliente.findMany({
    where: { ativo: true, ...(filtros.busca ? { OR: [{ nome: { contains: filtros.busca, mode: "insensitive" } }, ...(busca ? [{ telefone: { contains: busca } }] : [])] } : {}) },
    select: { id: true, nome: true, telefone: true }, orderBy: [{ nome: "asc" }, { id: "asc" }], take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
  })
  const itens = linhas.slice(0, filtros.limite)
  return { itens, proximoCursor: linhas.length > filtros.limite ? itens.at(-1)?.id ?? null : null }
}
export async function obterCliente(tenantId: string, id: string) {
  return prismaDoTenant(tenantId).cliente.findFirst({ where: { id, ativo: true }, select: { id: true, nome: true, telefone: true } })
}
export async function criarCliente(tenantId: string, dados: DadosCliente) {
  try {
    return await prismaDoTenant(tenantId).cliente.create({ data: { tenantId, nome: dados.nome, telefone: dados.telefone, origem: "MANUAL" }, select: { id: true, nome: true, telefone: true } })
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      const existente = await prismaDoTenant(tenantId).cliente.findUnique({ where: { tenantId_telefone: { tenantId, telefone: dados.telefone } }, select: { id: true } })
      throw new ErroDeNegocio(409, "TELEFONE_EM_USO", "Este telefone já está cadastrado. Selecione o cliente existente.", { details: existente ? [{ clienteId: existente.id }] : [] })
    }
    throw erro
  }
}
export async function exigirClienteDoTenant(tenantId: string, id: string) {
  const cliente = await obterCliente(tenantId, id)
  if (!cliente) throw naoEncontrado("Cliente")
  return cliente
}
