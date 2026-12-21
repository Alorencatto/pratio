import { normalizarTextoDeCorrespondencia } from "@/lib/domain/correspondencia-de-insumo"
import { normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import { prisma } from "@/lib/prisma"

import type { OfertaColetada } from "@/lib/integrations/mercados/tipos"

/** Grava produto e oferta no catálogo global. Não toca em Insumo. */
export async function gravarOfertaDeMercado(fonteId: string, coletaId: string, oferta: OfertaColetada) {
  const normalizada = normalizarOfertaDeMercado(oferta.precoCentavos, oferta.nome, undefined, {
    tamanhoPagina: oferta.tamanhoPagina,
  })
  const produto = await prisma.produtoMercado.upsert({
    where: { fonteId_codigoExterno: { fonteId, codigoExterno: oferta.codigoExterno } },
    create: {
      fonteId,
      codigoExterno: oferta.codigoExterno,
      nome: oferta.nome,
      nomeNormalizado: normalizarTextoDeCorrespondencia(oferta.nome),
      url: oferta.url,
      tamanhoTexto: normalizada.tamanhoTexto,
      quantidadeBase: normalizada.quantidadeBase,
      unidadeBase: normalizada.unidadeBase,
      comparavel: normalizada.comparavel,
      precoCentavos: oferta.precoCentavos,
      coletadoEm: new Date(),
    },
    update: {
      nome: oferta.nome,
      nomeNormalizado: normalizarTextoDeCorrespondencia(oferta.nome),
      url: oferta.url,
      tamanhoTexto: normalizada.tamanhoTexto,
      quantidadeBase: normalizada.quantidadeBase,
      unidadeBase: normalizada.unidadeBase,
      comparavel: normalizada.comparavel,
      precoCentavos: oferta.precoCentavos,
      coletadoEm: new Date(),
    },
  })

  await prisma.ofertaMercado.upsert({
    where: { coletaId_produtoId: { coletaId, produtoId: produto.id } },
    create: {
      coletaId,
      produtoId: produto.id,
      precoCentavos: oferta.precoCentavos,
      precoPorUnidadeBaseCentavos: normalizada.precoPorUnidadeBaseCentavos,
    },
    update: {
      precoCentavos: oferta.precoCentavos,
      precoPorUnidadeBaseCentavos: normalizada.precoPorUnidadeBaseCentavos,
      coletadoEm: new Date(),
    },
  })
}
