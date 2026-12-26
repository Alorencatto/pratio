import { randomUUID } from "node:crypto"

import {
  agruparExecucoesUsoIA,
  resumirUsoIA,
  tokensTotalDaMedicao,
  type AoUsarIA,
  type ExecucaoUsoIA,
  type RegistroUsoTokensIA,
  type ResumoUsoIA,
} from "@/lib/domain/uso-tokens-ia"
import { prisma } from "@/lib/prisma"

export type MedidorUsoIA = {
  execucaoId: string
  origem: string
  registros: RegistroUsoTokensIA[]
  aoUsar: AoUsarIA
  resumir: () => ResumoUsoIA
}

type RegistrarUso = (registro: RegistroUsoTokensIA) => Promise<void> | void

export async function registrarUsoTokensIA(registro: RegistroUsoTokensIA): Promise<void> {
  await prisma.usoTokensIA.create({
    data: {
      execucaoId: registro.execucaoId,
      origem: registro.origem,
      etapa: registro.etapa,
      provedor: registro.provedor,
      modelo: registro.modelo,
      tokensEntrada: registro.tokensEntrada,
      tokensSaida: registro.tokensSaida,
      tokensTotal: tokensTotalDaMedicao(registro),
      custoCentavos: registro.custoCentavos,
      latenciaMs: registro.latenciaMs,
      ...(registro.criadoEm ? { criadoEm: registro.criadoEm } : {}),
    },
  })
}

/**
 * Acumula o uso de tokens de uma execução e grava cada chamada no catálogo global.
 * Falha de gravação não derruba a coleta/análise: o resumo em memória continua válido.
 */
export function criarMedidorUsoIA(opcoes: {
  origem: string
  execucaoId?: string
  registrar?: RegistrarUso
}): MedidorUsoIA {
  const execucaoId = opcoes.execucaoId ?? randomUUID()
  const registros: RegistroUsoTokensIA[] = []
  const registrar = opcoes.registrar ?? registrarUsoTokensIA

  const aoUsar: AoUsarIA = async (medicao) => {
    const registro: RegistroUsoTokensIA = {
      ...medicao,
      tokensTotal: tokensTotalDaMedicao(medicao),
      origem: opcoes.origem,
      execucaoId,
      criadoEm: new Date(),
    }
    registros.push(registro)
    try {
      await registrar(registro)
    } catch (erro) {
      console.warn(
        `Uso de IA não foi gravado: ${erro instanceof Error ? erro.message : "erro desconhecido"}`,
      )
    }
  }

  return {
    execucaoId,
    origem: opcoes.origem,
    registros,
    aoUsar,
    resumir: () => resumirUsoIA(registros),
  }
}

export type FiltrosUsoTokensIA = {
  desde?: Date
  ate?: Date
  origem?: string
}

export type RelatorioUsoTokensIA = ResumoUsoIA & {
  execucoes: ExecucaoUsoIA[]
}

export async function consultarUsoTokensIA(
  filtros: FiltrosUsoTokensIA = {},
): Promise<RelatorioUsoTokensIA> {
  const registros = await prisma.usoTokensIA.findMany({
    where: {
      ...(filtros.origem ? { origem: filtros.origem } : {}),
      ...(filtros.desde || filtros.ate
        ? {
            criadoEm: {
              ...(filtros.desde ? { gte: filtros.desde } : {}),
              ...(filtros.ate ? { lte: filtros.ate } : {}),
            },
          }
        : {}),
    },
    orderBy: { criadoEm: "desc" },
    select: {
      execucaoId: true,
      origem: true,
      etapa: true,
      provedor: true,
      modelo: true,
      tokensEntrada: true,
      tokensSaida: true,
      tokensTotal: true,
      custoCentavos: true,
      latenciaMs: true,
      criadoEm: true,
    },
  })
  return {
    ...resumirUsoIA(registros),
    execucoes: agruparExecucoesUsoIA(registros),
  }
}
