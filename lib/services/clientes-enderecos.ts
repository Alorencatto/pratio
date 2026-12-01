import type { Prisma } from "@/lib/generated/prisma/client"
import { ErroDeNegocio } from "@/lib/http/erros"
import type { DadosEnderecoCliente } from "@/lib/schemas/cliente"

export const SELECT_ENDERECO = {
  id: true,
  apelido: true,
  cep: true,
  logradouro: true,
  numero: true,
  complemento: true,
  bairro: true,
  cidade: true,
  uf: true,
  referencia: true,
  padrao: true,
} as const

export function normalizarListaEnderecos(enderecos?: DadosEnderecoCliente[]): DadosEnderecoCliente[] {
  if (!enderecos || enderecos.length === 0) return []
  const jaTemPadrao = enderecos.some((e) => e.padrao)
  return enderecos.map((e, idx) => ({
    ...e,
    padrao: jaTemPadrao ? e.padrao : idx === 0,
  }))
}

export function validarPropriedadeEnderecos(
  enderecos: DadosEnderecoCliente[],
  idsExistentes: ReadonlySet<string>,
) {
  for (const endereco of enderecos) {
    if (endereco.id && !idsExistentes.has(endereco.id)) {
      throw new ErroDeNegocio(
        404,
        "ENDERECO_NAO_ENCONTRADO",
        "Um dos endereços informados não pertence a este cliente.",
      )
    }
  }
}

export async function sincronizarEnderecosDoCliente(
  tx: Prisma.TransactionClient,
  tenantId: string,
  clienteId: string,
  idsExistentes: ReadonlySet<string>,
  enderecos: DadosEnderecoCliente[],
) {
  await tx.clienteEndereco.updateMany({
    where: { clienteId, padrao: true },
    data: { padrao: false },
  })

  const idsMantidos = new Set(enderecos.map((e) => e.id).filter((x): x is string => Boolean(x)))
  const idsRemover = [...idsExistentes].filter((eid) => !idsMantidos.has(eid))
  if (idsRemover.length > 0) {
    await tx.clienteEndereco.deleteMany({
      where: { clienteId, id: { in: idsRemover } },
    })
  }

  for (const e of enderecos) {
    const payload = {
      apelido: e.apelido ?? null,
      cep: e.cep ?? null,
      logradouro: e.logradouro,
      numero: e.numero ?? null,
      complemento: e.complemento ?? null,
      bairro: e.bairro,
      cidade: e.cidade,
      uf: e.uf,
      referencia: e.referencia ?? null,
      padrao: e.padrao,
    }
    if (e.id) {
      await tx.clienteEndereco.update({ where: { id: e.id }, data: payload })
    } else {
      await tx.clienteEndereco.create({ data: { ...payload, tenantId, clienteId } })
    }
  }
}
