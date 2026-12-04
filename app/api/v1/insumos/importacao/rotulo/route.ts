import { NextResponse } from "next/server"
import { z } from "zod"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { ErroDeNegocio } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { ErroIA } from "@/lib/integrations/ia/contratos"
import { LIMITE_FOTO_ROTULO } from "@/lib/domain/rotulo-importado"
import { esquemaInsumo } from "@/lib/schemas/insumo"
import { importarInsumoPorRotulo } from "@/lib/services/ia/importar-rotulo"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** RF-108 / RF-1101: cadastra o insumo e os nutrientes extraídos do rótulo. */
export const POST = rota(async ({ request }) => {
  const { tenantId, userId, modulos } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  if (!modulos.includes("NUTRICAO")) {
    throw new ErroDeNegocio(403, "MODULO_NUTRICAO_NAO_DISPONIVEL", "A importação por foto requer o módulo de nutrição.")
  }
  if (Number(request.headers.get("content-length")) > LIMITE_FOTO_ROTULO + 16 * 1024) {
    throw new ErroDeNegocio(413, "IMAGEM_GRANDE", "A foto pode ter no máximo 5 MB.")
  }
  const formulario = await request.formData().catch(() => {
    throw new ErroDeNegocio(400, "FORMULARIO_INVALIDO", "Envie o nome do insumo e uma foto do rótulo.")
  })
  const nome = esquemaInsumo.shape.nome.parse(formulario.get("nome"))
  const imagem = z.instanceof(File, { message: "Escolha uma foto do rótulo." }).parse(formulario.get("imagem"))
  try {
    return NextResponse.json(await importarInsumoPorRotulo(tenantId, userId, nome, imagem), { status: 201 })
  } catch (erro) {
    if (!(erro instanceof ErroIA)) throw erro
    const status = erro.codigo === "IA_LIMITE_ATINGIDO" ? 429 : erro.codigo === "IA_GUARDRAIL" ? 400 : 503
    throw new ErroDeNegocio(status, erro.codigo, erro.message)
  }
}, { corpo: "multipart" })
