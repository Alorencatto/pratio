import { prisma } from "@/lib/prisma"

export const CRON_RECORRENCIAS = "recorrencias"
const LIMITE_HISTORICO = 40
const JANELA_401_MS = 60_000

export type ResultadoCron = "OK" | "FALHA" | "NAO_AUTORIZADO"

export async function registrarExecucaoCron(nome: string, resultado: ResultadoCron, contagem?: { gerados: number; falhas: number }) {
  if (resultado === "NAO_AUTORIZADO") {
    const recente = await prisma.execucaoCron.findFirst({
      where: { nome, resultado, createdAt: { gte: new Date(Date.now() - JANELA_401_MS) } },
      select: { id: true },
    })
    if (recente) return
  }
  await prisma.execucaoCron.create({
    data: { nome, resultado, gerados: contagem?.gerados ?? null, falhas: contagem?.falhas ?? null },
  })
  const antigas = await prisma.execucaoCron.findMany({
    where: { nome },
    orderBy: { createdAt: "desc" },
    skip: LIMITE_HISTORICO,
    select: { id: true },
  })
  if (antigas.length) await prisma.execucaoCron.deleteMany({ where: { id: { in: antigas.map((item) => item.id) } } })
}

export async function ultimasExecucoesCron(nome: string, limite = 5) {
  return prisma.execucaoCron.findMany({
    where: { nome },
    orderBy: { createdAt: "desc" },
    take: limite,
    select: { id: true, resultado: true, gerados: true, falhas: true, createdAt: true },
  })
}
