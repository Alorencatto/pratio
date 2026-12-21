import { prisma } from "@/lib/prisma"
import type { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"

export const FONTES_SALTO: {
  codigo: CodigoMercadoSalto
  nome: string
  endereco: string
  cep: string
  urlBase: string
}[] = [
  {
    codigo: "PAGUE_MENOS",
    nome: "Super Pague Menos",
    endereco: "Rua Nove de Julho, 1661, Salto/SP",
    cep: "13321-384",
    urlBase: "https://www.superpaguemenos.com.br",
  },
  {
    codigo: "SAO_VICENTE",
    nome: "São Vicente",
    endereco: "Av. Getúlio Vargas, 120, Jardim Elizabeth, Salto/SP",
    cep: "13326-000",
    urlBase: "https://www.svicente.com.br",
  },
  {
    codigo: "TENDA",
    nome: "Tenda Atacado",
    endereco: "Rodovia da Convenção, 760, Salto/SP",
    cep: "13324-240",
    urlBase: "https://www.tendaatacado.com.br",
  },
]

/** Garante as três lojas de Salto no catálogo global. */
export async function garantirFontesDeSalto() {
  for (const fonte of FONTES_SALTO) {
    await prisma.mercadoFonte.upsert({
      where: { codigo: fonte.codigo },
      create: {
        ...fonte,
        cidade: "Salto",
        uf: "SP",
      },
      update: {
        nome: fonte.nome,
        endereco: fonte.endereco,
        cep: fonte.cep,
        urlBase: fonte.urlBase,
      },
    })
  }
  return prisma.mercadoFonte.findMany({ orderBy: { codigo: "asc" } })
}
