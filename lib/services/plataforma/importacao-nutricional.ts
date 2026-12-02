import type { Prisma } from "@/lib/generated/prisma/client"
import type { OrigemValorNutricional } from "@/lib/generated/prisma/enums"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import { prepararImportacaoNutricional, type ImportacaoNutricional } from "@/lib/schemas/importacao-nutricional"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { marcarCalculosNutricionaisDesatualizadosPorInsumos } from "@/lib/services/nutricao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

type NutrienteImportado = ImportacaoNutricional["alimentos"][number]["nutrientes"][number]

const CAMPOS_COMPATIVEIS = {
  calorias: "calorias",
  proteinas: "proteinas",
  carboidratos: "carboidratos",
  gorduras: "gorduras",
  fibras: "fibras",
  sodio: "sodioMg",
} as const

const METADADOS_NUTRIENTES: Record<string, { nome: string; grupo: string; ordem: number; obrigatorioRotulo: boolean }> = {
  calorias: { nome: "Calorias", grupo: "Macronutrientes", ordem: 10, obrigatorioRotulo: true },
  proteinas: { nome: "Proteínas", grupo: "Macronutrientes", ordem: 20, obrigatorioRotulo: true },
  carboidratos: { nome: "Carboidratos", grupo: "Macronutrientes", ordem: 30, obrigatorioRotulo: true },
  gorduras: { nome: "Gorduras totais", grupo: "Macronutrientes", ordem: 40, obrigatorioRotulo: true },
  fibras: { nome: "Fibras alimentares", grupo: "Macronutrientes", ordem: 50, obrigatorioRotulo: true },
  sodio: { nome: "Sódio", grupo: "Minerais", ordem: 60, obrigatorioRotulo: true },
  vitamina_a: { nome: "Vitamina A", grupo: "Vitaminas", ordem: 100, obrigatorioRotulo: false },
  vitamina_c: { nome: "Vitamina C", grupo: "Vitaminas", ordem: 110, obrigatorioRotulo: false },
  vitamina_d: { nome: "Vitamina D", grupo: "Vitaminas", ordem: 120, obrigatorioRotulo: false },
  vitamina_e: { nome: "Vitamina E", grupo: "Vitaminas", ordem: 130, obrigatorioRotulo: false },
  vitamina_b1: { nome: "Vitamina B1", grupo: "Vitaminas", ordem: 140, obrigatorioRotulo: false },
  vitamina_b2: { nome: "Vitamina B2", grupo: "Vitaminas", ordem: 150, obrigatorioRotulo: false },
  vitamina_b3: { nome: "Vitamina B3", grupo: "Vitaminas", ordem: 160, obrigatorioRotulo: false },
  vitamina_b6: { nome: "Vitamina B6", grupo: "Vitaminas", ordem: 170, obrigatorioRotulo: false },
  vitamina_b9: { nome: "Vitamina B9", grupo: "Vitaminas", ordem: 180, obrigatorioRotulo: false },
  vitamina_b12: { nome: "Vitamina B12", grupo: "Vitaminas", ordem: 190, obrigatorioRotulo: false },
  calcio: { nome: "Cálcio", grupo: "Minerais", ordem: 200, obrigatorioRotulo: false },
  ferro: { nome: "Ferro", grupo: "Minerais", ordem: 210, obrigatorioRotulo: false },
  magnesio: { nome: "Magnésio", grupo: "Minerais", ordem: 220, obrigatorioRotulo: false },
  zinco: { nome: "Zinco", grupo: "Minerais", ordem: 230, obrigatorioRotulo: false },
  potassio: { nome: "Potássio", grupo: "Minerais", ordem: 240, obrigatorioRotulo: false },
}

export interface ResultadoImportacaoNutricional {
  fonteId: string
  alimentoIds: string[]
}

export interface ReferenciaNutricional {
  id: string
  nome: string
  categoria: string | null
  baseNutricional: ImportacaoNutricional["alimentos"][number]["baseNutricional"]
  fonte: { codigo: string; versao: string | null; url: string | null; atribuicao: string | null }
  nutrientes: Array<{
    chave: string
    nome: string
    unidade: NutrienteImportado["unidade"]
    valor: string | null
    estado: NutrienteImportado["estado"]
    origem: OrigemValorNutricional
  }>
  faltantes: string[]
}

function valorCompatibilidade(alimentos: ImportacaoNutricional["alimentos"][number]["nutrientes"], chave: string) {
  return alimentos.find((nutriente) => nutriente.chave === chave)?.valor ?? null
}

async function garantirNutriente(tx: Prisma.TransactionClient, nutriente: NutrienteImportado) {
  const metadados = METADADOS_NUTRIENTES[nutriente.chave] ?? { nome: nutriente.chave, grupo: "Outros", ordem: 1000, obrigatorioRotulo: false }
  const existente = await tx.nutriente.findUnique({ where: { chave: nutriente.chave } })
  if (existente && existente.unidade !== nutriente.unidade) {
    throw conflito("UNIDADE_NUTRIENTE_INCOMPATIVEL", "O nutriente " + nutriente.chave + " já está cadastrado com unidade incompatível.")
  }
  if (existente) return tx.nutriente.update({ where: { id: existente.id }, data: metadados })
  return tx.nutriente.create({ data: { chave: nutriente.chave, unidade: nutriente.unidade, ...metadados } })
}

/** Importa uma fonte global somente depois do gate de termos e checksum. RF-105. */
export async function importarLoteNutricional(
  entrada: unknown,
  opcoes: { checksumCalculado: string },
): Promise<ResultadoImportacaoNutricional> {
  if (!opcoes.checksumCalculado) throw new Error("O checksum calculado é obrigatório para importar a fonte.")
  const lote = prepararImportacaoNutricional(entrada, opcoes)

  return prisma.$transaction(async (tx) => {
    const fonteExistente = await tx.fonteNutricional.findUnique({
      where: { codigo_versao: { codigo: lote.fonte.codigo, versao: lote.fonte.versao } },
    })
    if (fonteExistente && fonteExistente.checksum !== lote.fonte.checksum) {
      throw conflito("CHECKSUM_FONTE_DIVERGENTE", "A versão da fonte já foi importada com outro checksum.")
    }

    const fonte =
      fonteExistente ??
      (await tx.fonteNutricional.create({
        data: {
          codigo: lote.fonte.codigo,
          nome: lote.fonte.nome,
          versao: lote.fonte.versao,
          url: lote.fonte.url,
          checksum: lote.fonte.checksum,
          termosVerificados: lote.fonte.termosVerificados,
          termosVerificadosEm: new Date(lote.fonte.termosVerificadosEm as string),
          atribuicao: lote.fonte.atribuicao,
          importadoEm: new Date(),
        },
      }))

    const alimentoIds: string[] = []
    for (const alimento of lote.alimentos) {
      const referencia = await tx.alimentoReferencia.upsert({
        where: {
          fonteNutricionalId_codigoFonte: {
            fonteNutricionalId: fonte.id,
            codigoFonte: alimento.codigoFonte,
          },
        },
        update: {
          fonte: lote.fonte.codigo,
          nome: alimento.nome,
          categoria: alimento.categoria,
          baseNutricional: alimento.baseNutricional,
          calorias: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.calorias),
          proteinas: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.proteinas),
          carboidratos: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.carboidratos),
          gorduras: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.gorduras),
          fibras: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.fibras),
          sodioMg: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.sodio),
        },
        create: {
          fonte: lote.fonte.codigo,
          fonteNutricionalId: fonte.id,
          codigoFonte: alimento.codigoFonte,
          nome: alimento.nome,
          categoria: alimento.categoria,
          baseNutricional: alimento.baseNutricional,
          calorias: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.calorias),
          proteinas: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.proteinas),
          carboidratos: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.carboidratos),
          gorduras: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.gorduras),
          fibras: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.fibras),
          sodioMg: valorCompatibilidade(alimento.nutrientes, CAMPOS_COMPATIVEIS.sodio),
        },
      })
      alimentoIds.push(referencia.id)

      for (const nutrienteImportado of alimento.nutrientes) {
        const nutriente = await garantirNutriente(tx, nutrienteImportado)
        await tx.alimentoReferenciaNutriente.upsert({
          where: {
            alimentoReferenciaId_nutrienteId: {
              alimentoReferenciaId: referencia.id,
              nutrienteId: nutriente.id,
            },
          },
          update: {
            valor: nutrienteImportado.valor,
            estado: nutrienteImportado.estado,
            unidade: nutrienteImportado.unidade,
            origem: "REFERENCIA",
            marcadorFonte: nutrienteImportado.marcadorFonte,
          },
          create: {
            alimentoReferenciaId: referencia.id,
            nutrienteId: nutriente.id,
            valor: nutrienteImportado.valor,
            estado: nutrienteImportado.estado,
            unidade: nutrienteImportado.unidade,
            origem: "REFERENCIA",
            marcadorFonte: nutrienteImportado.marcadorFonte,
          },
        })
      }
    }

    return { fonteId: fonte.id, alimentoIds }
  })
}

export async function buscarReferenciasNutricionais(tenantId: string, busca?: string): Promise<ReferenciaNutricional[]> {
  const referencias = await prismaDoTenant(tenantId).alimentoReferencia.findMany({
    where: busca ? { nome: { contains: busca, mode: "insensitive" } } : undefined,
    include: {
      fonteNutricional: { select: { codigo: true, versao: true, url: true, atribuicao: true } },
      nutrientes: {
        include: { nutriente: { select: { chave: true, nome: true, ordem: true } } },
        orderBy: { nutriente: { ordem: "asc" } },
      },
    },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
  })

  return referencias.map((referencia) => {
    const nutrientes = referencia.nutrientes.map((nutriente) => ({
      chave: nutriente.nutriente.chave,
      nome: nutriente.nutriente.nome,
      unidade: nutriente.unidade,
      valor: nutriente.valor?.toFixed(3) ?? null,
      estado: nutriente.estado,
      origem: nutriente.origem,
    }))
    return {
      id: referencia.id,
      nome: referencia.nome,
      categoria: referencia.categoria,
      baseNutricional: referencia.baseNutricional,
      fonte: referencia.fonteNutricional
        ? referencia.fonteNutricional
        : { codigo: referencia.fonte, versao: null, url: null, atribuicao: null },
      nutrientes,
      faltantes: nutrientes.filter((nutriente) => nutriente.estado === "DESCONHECIDO").map((nutriente) => nutriente.chave),
    }
  })
}

export async function obterNutricionalDoInsumo(tenantId: string, insumoId: string): Promise<ReferenciaNutricional | null> {
  const insumo = await prismaDoTenant(tenantId).insumo.findFirst({
    where: { id: insumoId },
    select: {
      alimentoReferencia: {
        include: {
          fonteNutricional: { select: { codigo: true, versao: true, url: true, atribuicao: true } },
          nutrientes: {
            include: { nutriente: { select: { id: true, chave: true, nome: true, ordem: true } } },
            orderBy: { nutriente: { ordem: "asc" } },
          },
        },
      },
      nutrientes: { select: { nutrienteId: true, valor: true, estado: true, unidade: true, origem: true } },
    },
  })
  if (!insumo?.alimentoReferencia) return null

  const overrides = new Map(insumo.nutrientes.map((item) => [item.nutrienteId, item]))
  const nutrientes = insumo.alimentoReferencia.nutrientes.map((item) => {
    const override = overrides.get(item.nutrienteId)
    return {
      chave: item.nutriente.chave,
      nome: item.nutriente.nome,
      unidade: override?.unidade ?? item.unidade,
      valor: override?.valor?.toFixed(3) ?? item.valor?.toFixed(3) ?? null,
      estado: override?.estado ?? item.estado,
      origem: override?.origem ?? item.origem,
    }
  })
  return {
    id: insumo.alimentoReferencia.id,
    nome: insumo.alimentoReferencia.nome,
    categoria: insumo.alimentoReferencia.categoria,
    baseNutricional: insumo.alimentoReferencia.baseNutricional,
    fonte: insumo.alimentoReferencia.fonteNutricional
      ? insumo.alimentoReferencia.fonteNutricional
      : { codigo: insumo.alimentoReferencia.fonte, versao: null, url: null, atribuicao: null },
    nutrientes,
    faltantes: nutrientes.filter((item) => item.estado === "DESCONHECIDO").map((item) => item.chave),
  }
}

export async function vincularAlimentoReferenciaAoInsumo(
  tenantId: string,
  insumoId: string,
  alimentoReferenciaId: string,
  userId?: string,
): Promise<void> {
  const db = prismaDoTenant(tenantId)
  const referencia = await db.alimentoReferencia.findUnique({ where: { id: alimentoReferenciaId }, select: { id: true } })
  if (!referencia) throw naoEncontrado("Alimento de referência")
  const insumo = await db.insumo.findFirst({ where: { id: insumoId }, select: { id: true, alimentoReferenciaId: true } })
  if (!insumo) throw naoEncontrado("Insumo")
  await db.$transaction(async (tx) => {
    await tx.insumo.update({ where: { id: insumo.id }, data: { alimentoReferenciaId: referencia.id } })
    await marcarCalculosNutricionaisDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [insumo.id])
  })
  if (userId) {
    await registrarAuditoria({
      tenantId,
      userId,
      entidade: "Insumo",
      entidadeId: insumo.id,
      acao: "VINCULAR_REFERENCIA_NUTRICIONAL",
      antes: { alimentoReferenciaId: insumo.alimentoReferenciaId },
      depois: { alimentoReferenciaId: referencia.id },
    })
  }
}
