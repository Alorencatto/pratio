import { CATALOGO_NUTRIENTES } from "@/lib/domain/catalogo-nutrientes"
import { prisma } from "@/lib/prisma"

/** Garante o catálogo global usado pelo cadastro manual. Não grava valor de alimento. */
export async function garantirCatalogoNutricional() {
  for (const item of CATALOGO_NUTRIENTES) {
    const existente = await prisma.nutriente.findUnique({ where: { chave: item.chave }, select: { id: true, unidade: true } })
    if (existente) {
      await prisma.nutriente.update({
        where: { id: existente.id },
        data: { nome: item.nome, grupo: item.grupo, ordem: item.ordem, obrigatorioRotulo: item.obrigatorioRotulo },
      })
      continue
    }
    await prisma.nutriente.create({
      data: {
        chave: item.chave,
        nome: item.nome,
        grupo: item.grupo,
        ordem: item.ordem,
        unidade: item.unidade,
        obrigatorioRotulo: item.obrigatorioRotulo,
      },
    })
  }
}
