import { normalizarRotulo } from "@/lib/domain/rotulo-importado"
import { ErroDeNegocio, conflito } from "@/lib/http/erros"
import { criarFormularioDeInsumo } from "@/lib/services/formulario-insumo"
import { extrairMacrosDeRotulo } from "@/lib/services/ia/ocr-rotulo"
import { garantirCatalogoNutricional } from "@/lib/services/plataforma/catalogo-nutricional"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function importarInsumoPorRotulo(tenantId: string, usuarioId: string, nome: string, imagem: File) {
  const db = prismaDoTenant(tenantId)
  if (await db.insumo.findFirst({ where: { nome }, select: { id: true } })) {
    throw conflito("NOME_EM_USO", "Já existe um insumo com esse nome.")
  }

  const proposta = await extrairMacrosDeRotulo({
    tenantId, usuarioId, arquivo: imagem, mimeType: imagem.type, nomeArquivo: imagem.name,
  })
  const rotulo = normalizarRotulo(proposta)
  if (!rotulo) {
    throw new ErroDeNegocio(422, "ROTULO_ILEGIVEL", "Não foi possível identificar a tabela nutricional. Envie uma foto nítida com os valores e a unidade da porção.")
  }

  const embalagem = proposta.embalagem
  const unidadeEmbalagem = embalagem?.unidade
  const baseEmbalagem = unidadeEmbalagem === "KG" ? "G" : unidadeEmbalagem === "L" ? "ML" : unidadeEmbalagem
  const quantidadeBase = embalagem ? embalagem.quantidade * (unidadeEmbalagem === "KG" || unidadeEmbalagem === "L" ? 1000 : 1) : 0
  const quantidade = baseEmbalagem === rotulo.unidade && quantidadeBase >= 0.001 && quantidadeBase <= 999_999_999
    ? Number(quantidadeBase.toFixed(3))
    : 100

  await garantirCatalogoNutricional()
  const catalogo = await db.nutriente.findMany({ where: { chave: { in: [...rotulo.nutrientes.keys()] } } })
  try {
    const { id } = await criarFormularioDeInsumo(tenantId, usuarioId, {
      cadastro: {
        nome, tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: rotulo.unidade,
        embalagemQuantidade: quantidade, embalagemPrecoCentavos: 0, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
      },
      ajustes: { fornecedorPadraoId: null, xicaraNaBase: null, colherNaBase: null },
      nutricao: {
        nutrientes: catalogo.map(({ id: nutrienteId, chave, unidade }) => ({
          nutrienteId, unidade, valor: rotulo.nutrientes.get(chave) ?? null,
          estado: "CONHECIDO", observacao: "Estimativa extraída da foto do rótulo.",
        })),
      },
    }, { permiteNutricao: true })
    return { id }
  } catch (erro) {
    if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2002") {
      throw conflito("NOME_EM_USO", "Já existe um insumo com esse nome.")
    }
    throw erro
  }
}
