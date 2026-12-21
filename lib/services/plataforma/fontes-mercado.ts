import { prisma } from "@/lib/prisma"
import type { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"

export type DefinicaoFonteMercado = {
  codigo: CodigoMercadoSalto
  nome: string
  endereco: string
  cep: string
  urlBase: string
  cidade?: string
  uf?: string
}

export const FONTES_SALTO: DefinicaoFonteMercado[] = [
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

/** Mercados adicionais usados no motor de coleta via CLI (fora da UI por enquanto). */
export const FONTES_EXTRAS_CLI: DefinicaoFonteMercado[] = [
  {
    codigo: "SONDA",
    nome: "Sonda Delivery",
    endereco: "Avenida José Maria Marques de Oliveira, 711, Salto/SP",
    cep: "13327-300",
    urlBase: "https://www.sondadelivery.com.br/salto2",
    cidade: "Salto",
    uf: "SP",
  },
  {
    codigo: "MAX_ATACADISTA",
    nome: "Max Atacadista",
    endereco: "Lojas Max Atacadista",
    cep: "13320-000",
    urlBase: "https://www.maxatacadista.com.br",
    cidade: "Salto",
    uf: "SP",
  },
  {
    codigo: "DELTA",
    nome: "Delta Supermercados",
    endereco: "Loja Online Delta Supermercados",
    cep: "13320-000",
    urlBase: "https://www.loja.deltasuper.com.br",
    cidade: "Salto",
    uf: "SP",
  },
]

export const TODAS_FONTES_MERCADO: readonly DefinicaoFonteMercado[] = [
  ...FONTES_SALTO,
  ...FONTES_EXTRAS_CLI,
]

/** Garante as fontes solicitadas no catálogo global. Sem opções, mantém apenas as três lojas de Salto. */
export async function garantirFontesDeMercado(opcoes: {
  incluirExtrasCli?: boolean
  codigos?: readonly CodigoMercadoSalto[]
} = {}) {
  const base = opcoes.incluirExtrasCli || opcoes.codigos?.length
    ? TODAS_FONTES_MERCADO
    : FONTES_SALTO
  const selecionadas = opcoes.codigos?.length
    ? base.filter((fonte) => opcoes.codigos!.includes(fonte.codigo))
    : base

  for (const fonte of selecionadas) {
    await prisma.mercadoFonte.upsert({
      where: { codigo: fonte.codigo },
      create: {
        codigo: fonte.codigo,
        nome: fonte.nome,
        endereco: fonte.endereco,
        cep: fonte.cep,
        urlBase: fonte.urlBase,
        cidade: fonte.cidade ?? "Salto",
        uf: fonte.uf ?? "SP",
      },
      update: {
        nome: fonte.nome,
        endereco: fonte.endereco,
        cep: fonte.cep,
        urlBase: fonte.urlBase,
        cidade: fonte.cidade ?? "Salto",
        uf: fonte.uf ?? "SP",
      },
    })
  }
  return prisma.mercadoFonte.findMany({
    where: { codigo: { in: selecionadas.map((fonte) => fonte.codigo) } },
    orderBy: { codigo: "asc" },
  })
}

/** Garante as três lojas de Salto no catálogo global (usado pela interface e cron). */
export async function garantirFontesDeSalto() {
  return garantirFontesDeMercado({ incluirExtrasCli: false })
}
