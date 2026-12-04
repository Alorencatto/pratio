export type EstadoNutrienteRotulagem = "CONHECIDO" | "TRACO" | "DESCONHECIDO"
export type TipoProdutoRotulagem = "MARMITA" | "DOCE" | "SALGADO" | "BEBIDA" | "KIT" | "OUTRO"

export interface EntradaRotulagem {
  produto: { tipo: TipoProdutoRotulagem; validadeDias: number | null; pesoLiquidoG: number | null; porcaoQuantidade: number | null; porcaoUnidade: "G" | "ML" | "UN" | null; porcoesPorEmbalagem: number | null; medidaCaseira: string | null; ingredientes: string[]; estadoAlergenico: "PENDENTE" | "REVISADO" }
  negocio: { nome: string; documento: string | null }
  calculo: { estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"; quantidadeFinal: number | null; unidadeFinal: "G" | "ML" | null; nutrientes: Array<{ chave: string; valorPor100: number | null; valorPorPorcao: number | null; unidade: "KCAL" | "G" | "MG" | "UG"; estado: EstadoNutrienteRotulagem }> } | null
}

export interface BloqueioRotulagem { codigo: string; mensagem: string }
export interface ResultadoProntidaoEtiqueta { pronta: boolean; versao: string; bloqueios: BloqueioRotulagem[] }

const NUTRIENTES_OBRIGATORIOS = ["calorias", "carboidratos", "acucares_totais", "acucares_adicionados", "proteinas", "gorduras", "gorduras_saturadas", "gorduras_trans", "fibras", "sodio"]
const BLOQUEIOS: Record<string, string> = {
  NUTRICAO_AUSENTE: "Calcule a informação nutricional antes de gerar a etiqueta.",
  NUTRICAO_DESATUALIZADA: "A informação nutricional está desatualizada.",
  NUTRIENTE_OBRIGATORIO_AUSENTE: "Há nutriente obrigatório sem valor conhecido.",
  PORCAO_INVALIDA: "Informe quantidade e unidade válidas para a porção.",
  RENDIMENTO_INVALIDO: "O rendimento final do produto não está disponível.",
  PESO_LIQUIDO_AUSENTE: "Informe o peso líquido do produto.",
  PORCOES_AUSENTES: "Informe o número de porções por embalagem.",
  MEDIDA_CASEIRA_AUSENTE: "Informe a medida caseira da porção.",
  INGREDIENTES_AUSENTES: "Informe os ingredientes do rótulo.",
  ALERGENICOS_PENDENTES: "Revise os alergênicos antes de gerar a etiqueta.",
  IDENTIFICACAO_PRODUTOR_AUSENTE: "Informe a identificação do produtor.",
  VALIDADE_AUSENTE: "Informe a validade do produto.",
  TIPO_NAO_SUPORTADO: "A categoria do produto ainda não tem checklist regulatório configurado.",
}

function adicionar(bloqueios: BloqueioRotulagem[], codigo: string) { if (!bloqueios.some((item) => item.codigo === codigo)) bloqueios.push({ codigo, mensagem: BLOQUEIOS[codigo] ?? "Requisito regulatório pendente." }) }

export function validarProntidaParaEtiqueta(entrada: EntradaRotulagem): ResultadoProntidaoEtiqueta {
  const bloqueios: BloqueioRotulagem[] = []
  if (!entrada.calculo) adicionar(bloqueios, "NUTRICAO_AUSENTE")
  else {
    if (entrada.calculo.estado === "DESATUALIZADO") adicionar(bloqueios, "NUTRICAO_DESATUALIZADA")
    if (entrada.calculo.estado !== "COMPLETO") adicionar(bloqueios, "NUTRIENTE_OBRIGATORIO_AUSENTE")
    const porChave = new Map(entrada.calculo.nutrientes.map((item) => [item.chave, item]))
    for (const chave of NUTRIENTES_OBRIGATORIOS) {
      const nutriente = porChave.get(chave)
      const valorDisponivel = nutriente && nutriente.estado !== "DESCONHECIDO" && (nutriente.valorPor100 !== null || nutriente.estado === "TRACO") && (nutriente.valorPorPorcao !== null || nutriente.estado === "TRACO")
      if (!valorDisponivel) adicionar(bloqueios, "NUTRIENTE_OBRIGATORIO_AUSENTE")
    }
  }
  if (!entrada.produto.porcaoQuantidade || !entrada.produto.porcaoUnidade || entrada.produto.porcaoUnidade === "UN") adicionar(bloqueios, "PORCAO_INVALIDA")
  if (!entrada.calculo?.quantidadeFinal || !entrada.calculo.unidadeFinal) adicionar(bloqueios, "RENDIMENTO_INVALIDO")
  if (!entrada.produto.pesoLiquidoG || entrada.produto.pesoLiquidoG <= 0) adicionar(bloqueios, "PESO_LIQUIDO_AUSENTE")
  if (!entrada.produto.porcoesPorEmbalagem || entrada.produto.porcoesPorEmbalagem <= 0) adicionar(bloqueios, "PORCOES_AUSENTES")
  if (!entrada.produto.medidaCaseira?.trim()) adicionar(bloqueios, "MEDIDA_CASEIRA_AUSENTE")
  if (!entrada.produto.ingredientes.length) adicionar(bloqueios, "INGREDIENTES_AUSENTES")
  if (entrada.produto.estadoAlergenico !== "REVISADO") adicionar(bloqueios, "ALERGENICOS_PENDENTES")
  if (!entrada.negocio.nome.trim() || !entrada.negocio.documento?.trim()) adicionar(bloqueios, "IDENTIFICACAO_PRODUTOR_AUSENTE")
  if (!entrada.produto.validadeDias || entrada.produto.validadeDias <= 0) adicionar(bloqueios, "VALIDADE_AUSENTE")
  if (entrada.produto.tipo === "KIT") adicionar(bloqueios, "TIPO_NAO_SUPORTADO")
  return { pronta: bloqueios.length === 0, versao: "RDC-429-2020_IN-75-2020_RDC-727-2022_MVP-1", bloqueios }
}
