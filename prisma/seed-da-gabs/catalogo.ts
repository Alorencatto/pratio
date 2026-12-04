/* eslint-disable max-lines -- catálogo de receitas e produtos fit do seed. */
import type { DadosProduto } from "../../lib/schemas/produto"
import type { DadosReceita } from "../../lib/schemas/receita"
import { prisma } from "../../lib/prisma"
import { garantirCatalogoNutricional } from "../../lib/services/plataforma/catalogo-nutricional"
import {
  gravarInsumoDemo,
  obterCategoria,
  obterFornecedor,
  salvarProduto,
  salvarReceita,
  semearEstoqueInicial,
} from "../seed-demo/apoio"
import {
  CATEGORIAS,
  COMPRA_FIT,
  FORNECEDOR_PRINCIPAL,
  FORNECEDORES,
  INSUMOS_FIT,
  ORDEM_DAS_CATEGORIAS,
  PRODUTOS,
} from "./dados"

type MapaDeInsumos = Map<string, string>

/** IDs dos insumos já gravados no tenant, indexados pelo nome exibido. */
export async function mapaDeInsumos(tenantId: string): Promise<MapaDeInsumos> {
  const insumos = await prisma.insumo.findMany({ where: { tenantId }, select: { id: true, nome: true } })
  return new Map(insumos.map((insumo) => [insumo.nome, insumo.id]))
}

function exigirInsumo(insumos: MapaDeInsumos, nome: string): string {
  const id = insumos.get(nome)
  if (!id) throw new Error(`Insumo "${nome}" não encontrado no tenant. Rode o seed geral antes dos extras fit.`)
  return id
}

export async function semearInsumosFit(tenantId: string): Promise<MapaDeInsumos> {
  await garantirCatalogoNutricional()
  const [nutrientes, fornecedor] = await Promise.all([
    prisma.nutriente.findMany({ orderBy: { ordem: "asc" }, select: { id: true, chave: true, unidade: true } }),
    obterFornecedor(tenantId, FORNECEDOR_PRINCIPAL, "Distribuidora criada pelo seed da Da Gabs."),
  ])

  const ids: MapaDeInsumos = new Map()
  for (const item of INSUMOS_FIT) {
    const categoria = await obterCategoria(tenantId, "INSUMO", item.categoria, ORDEM_DAS_CATEGORIAS[item.categoria] ?? 0)
    const id = await gravarInsumoDemo(tenantId, fornecedor.id, categoria.id, item, nutrientes)
    ids.set(item.nome, id)
  }
  return ids
}

export async function semearEstoqueFit(tenantId: string, userId: string) {
  await semearEstoqueInicial(tenantId, userId, {
    compraId: COMPRA_FIT.id,
    data: COMPRA_FIT.data,
    fornecedorNome: FORNECEDORES.hortifruti,
    fornecedorObservacoes: "Hortifruti criado pelo seed da Da Gabs.",
    observacoes: COMPRA_FIT.observacoes,
    itens: INSUMOS_FIT,
  })
}

async function criarReceitasFit(tenantId: string, userId: string, insumos: MapaDeInsumos) {
  const item = (nome: string, quantidade: number, unidade: "G" | "ML" | "UN", ordem: number) => ({
    insumoId: exigirInsumo(insumos, nome),
    quantidade,
    unidade,
    quantidadeEhBruta: true,
    ordem,
  })

  const receitas: DadosReceita[] = [
    {
      nome: "Frango grelhado",
      descricao: "Peito de frango grelhado no azeite com alho, base das marmitas fit.",
      modoPreparo:
        "Tempere o peito de frango com alho, sal e azeite. Grelhe em frigideira quente por 5 minutos de cada lado, até dourar e cozinhar por dentro. Descanse e corte em tiras.",
      rendimentoQtde: 850,
      rendimentoUnidade: "G",
      perdaPercent: 15,
      tempoPreparoMin: 25,
      validadeDias: 4,
      ativo: true,
      itens: [
        item("Peito de frango", 1000, "G", 0),
        item("Azeite de oliva extra virgem", 15, "ML", 1),
        item("Alho", 10, "G", 2),
        item("Sal refinado", 6, "G", 3),
      ],
    },
    {
      nome: "Batata-doce assada",
      descricao: "Cubos de batata-doce assados com azeite e sal.",
      modoPreparo:
        "Corte a batata-doce em cubos, misture com azeite e sal e asse a 200 °C por 25 minutos, virando na metade do tempo.",
      rendimentoQtde: 850,
      rendimentoUnidade: "G",
      perdaPercent: 15,
      tempoPreparoMin: 35,
      validadeDias: 4,
      ativo: true,
      itens: [
        item("Batata-doce", 1000, "G", 0),
        item("Azeite de oliva extra virgem", 12, "ML", 1),
        item("Sal refinado", 5, "G", 2),
      ],
    },
    {
      nome: "Quinoa colorida",
      descricao: "Quinoa cozida com tomate, cenoura e cebola, temperada com azeite.",
      modoPreparo:
        "Lave a quinoa e cozinhe em água fervente por 15 minutos. Refogue a cebola e a cenoura no azeite, junte o tomate e a quinoa, ajuste o sal e misture.",
      rendimentoQtde: 900,
      rendimentoUnidade: "G",
      perdaPercent: 0,
      tempoPreparoMin: 30,
      validadeDias: 3,
      ativo: true,
      itens: [
        item("Quinoa em grãos", 300, "G", 0),
        item("Tomate", 150, "G", 1),
        item("Cenoura", 100, "G", 2),
        item("Cebola", 50, "G", 3),
        item("Azeite de oliva extra virgem", 10, "ML", 4),
        item("Sal refinado", 5, "G", 5),
      ],
    },
    {
      nome: "Grão-de-bico temperado",
      descricao: "Grão-de-bico cozido e refogado com alho, cebola e azeite.",
      modoPreparo:
        "Deixe o grão-de-bico de molho por 8 horas e cozinhe até ficar macio. Refogue alho e cebola no azeite, junte o grão-de-bico, ajuste o sal e misture.",
      rendimentoQtde: 1100,
      rendimentoUnidade: "G",
      perdaPercent: 0,
      tempoPreparoMin: 50,
      validadeDias: 3,
      ativo: true,
      itens: [
        item("Grão-de-bico", 500, "G", 0),
        item("Cebola", 50, "G", 1),
        item("Alho", 10, "G", 2),
        item("Azeite de oliva extra virgem", 15, "ML", 3),
        item("Sal refinado", 6, "G", 4),
      ],
    },
    {
      nome: "Panqueca de banana com aveia",
      descricao: "Panqueca fit de banana, aveia e ovos, sem açúcar adicionado.",
      modoPreparo:
        "Amasse as bananas, misture com os ovos e a aveia e deixe descansar por 5 minutos. Doure porções em frigideira antiaderente dos dois lados.",
      rendimentoQtde: 600,
      rendimentoUnidade: "G",
      perdaPercent: 0,
      tempoPreparoMin: 20,
      validadeDias: 3,
      ativo: true,
      itens: [
        item("Banana prata", 300, "G", 0),
        item("Aveia em flocos", 150, "G", 1),
        item("Ovos", 200, "G", 2),
      ],
    },
    {
      nome: "Granola caseira",
      descricao: "Granola de aveia, castanha-de-caju, chia e linhaça tostada no azeite.",
      modoPreparo:
        "Misture a aveia, as castanhas picadas, a chia e a linhaça. Umedeça com azeite e açúcar mascavo, espalhe em assadeira e asse a 160 °C por 20 minutos, mexendo na metade.",
      rendimentoQtde: 500,
      rendimentoUnidade: "G",
      perdaPercent: 0,
      tempoPreparoMin: 30,
      validadeDias: 15,
      ativo: true,
      itens: [
        item("Aveia em flocos", 300, "G", 0),
        item("Castanha-de-caju", 80, "G", 1),
        item("Semente de chia", 30, "G", 2),
        item("Semente de linhaça", 30, "G", 3),
        item("Açúcar mascavo", 40, "G", 4),
        item("Azeite de oliva extra virgem", 20, "ML", 5),
      ],
    },
    {
      nome: "Suco verde detox",
      descricao: "Suco de laranja, folhas, banana e gengibre, sem açúcar.",
      modoPreparo:
        "Bata a laranja descascada, o mix de folhas, a banana e o gengibre com água gelada. Coe se preferir e sirva imediatamente.",
      rendimentoQtde: 1000,
      rendimentoUnidade: "ML",
      perdaPercent: 0,
      tempoPreparoMin: 10,
      validadeDias: 2,
      ativo: true,
      itens: [
        item("Laranja pera", 400, "G", 0),
        item("Mix de folhas", 60, "G", 1),
        item("Banana prata", 120, "G", 2),
        item("Gengibre", 10, "G", 3),
      ],
    },
    {
      nome: "Salmão grelhado",
      descricao: "Filé de salmão grelhado com azeite e sal.",
      modoPreparo:
        "Tempere o salmão com sal e azeite. Grelhe com a pele para baixo por 4 minutos, vire e finalize por mais 3 minutos.",
      rendimentoQtde: 800,
      rendimentoUnidade: "G",
      perdaPercent: 20,
      tempoPreparoMin: 20,
      validadeDias: 3,
      ativo: true,
      itens: [
        item("Filé de salmão", 1000, "G", 0),
        item("Azeite de oliva extra virgem", 12, "ML", 1),
        item("Sal refinado", 5, "G", 2),
      ],
    },
    {
      nome: "Tofu grelhado",
      descricao: "Tofu firme grelhado com alho e azeite, opção vegetariana.",
      modoPreparo:
        "Seque o tofu, corte em fatias e tempere com alho e sal. Grelhe no azeite até dourar dos dois lados.",
      rendimentoQtde: 450,
      rendimentoUnidade: "G",
      perdaPercent: 10,
      tempoPreparoMin: 20,
      validadeDias: 3,
      ativo: true,
      itens: [
        item("Tofu firme", 500, "G", 0),
        item("Azeite de oliva extra virgem", 10, "ML", 1),
        item("Alho", 8, "G", 2),
        item("Sal refinado", 4, "G", 3),
      ],
    },
  ]

  const ids = new Map<string, string>()
  for (const receita of receitas) ids.set(receita.nome, await salvarReceita(tenantId, userId, receita))
  return ids
}

async function criarProdutosFit(tenantId: string, userId: string, insumos: MapaDeInsumos, receitas: Map<string, string>) {
  const categoriaMarmitas = await obterCategoria(tenantId, "PRODUTO", CATEGORIAS.marmitas, 1)
  const categoriaLanches = await obterCategoria(tenantId, "PRODUTO", CATEGORIAS.lanches, 2)
  const categoriaBebidas = await obterCategoria(tenantId, "PRODUTO", CATEGORIAS.bebidas, 3)
  const receita = (nome: string) => receitas.get(nome) as string
  const embalagem = (nome: string) => exigirInsumo(insumos, nome)

  const produtos: DadosProduto[] = [
    {
      nome: PRODUTOS.bowlDeFrango,
      descricao: "Bowl com frango grelhado, batata-doce, quinoa colorida e mix de folhas. Prato de 420 g.",
      tipo: "MARMITA",
      categoriaId: categoriaMarmitas.id,
      rotuloUnidadeVenda: "bowl",
      tempoPreparoMin: 15,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 2890,
      ativo: true,
      pesoLiquidoG: 420,
      porcaoQuantidade: 420,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 bowl",
      exibirNutricional: true,
      itens: [
        { receitaId: receita("Frango grelhado"), quantidade: 150, unidade: "G", ordem: 0 },
        { receitaId: receita("Batata-doce assada"), quantidade: 120, unidade: "G", ordem: 1 },
        { receitaId: receita("Quinoa colorida"), quantidade: 100, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Mix de folhas"), quantidade: 30, unidade: "G", ordem: 3 },
        { insumoId: embalagem("Tomate-cereja"), quantidade: 20, unidade: "G", ordem: 4 },
        { insumoId: embalagem("Marmita com tampa"), quantidade: 1, unidade: "UN", ordem: 5 },
        { insumoId: embalagem("Sacola kraft"), quantidade: 1, unidade: "UN", ordem: 6 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 7 },
      ],
    },
    {
      nome: PRODUTOS.marmitaDeSalmao,
      descricao: "Salmão grelhado com batata-doce e mix de folhas. Prato de 380 g.",
      tipo: "MARMITA",
      categoriaId: categoriaMarmitas.id,
      rotuloUnidadeVenda: "marmita",
      tempoPreparoMin: 15,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 3490,
      ativo: true,
      pesoLiquidoG: 380,
      porcaoQuantidade: 380,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 marmita",
      exibirNutricional: true,
      itens: [
        { receitaId: receita("Salmão grelhado"), quantidade: 150, unidade: "G", ordem: 0 },
        { receitaId: receita("Batata-doce assada"), quantidade: 120, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Mix de folhas"), quantidade: 40, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Marmita com tampa"), quantidade: 1, unidade: "UN", ordem: 3 },
        { insumoId: embalagem("Sacola kraft"), quantidade: 1, unidade: "UN", ordem: 4 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 5 },
      ],
    },
    {
      nome: PRODUTOS.saladaDeGraoDeBico,
      descricao: "Salada de grão-de-bico temperado, mix de folhas, tomate-cereja e azeite. Prato de 360 g.",
      tipo: "MARMITA",
      categoriaId: categoriaMarmitas.id,
      rotuloUnidadeVenda: "salada",
      tempoPreparoMin: 10,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 2490,
      ativo: true,
      pesoLiquidoG: 360,
      porcaoQuantidade: 360,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 pote",
      exibirNutricional: true,
      itens: [
        { receitaId: receita("Grão-de-bico temperado"), quantidade: 180, unidade: "G", ordem: 0 },
        { insumoId: embalagem("Mix de folhas"), quantidade: 80, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Tomate-cereja"), quantidade: 60, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Azeite de oliva extra virgem"), quantidade: 10, unidade: "ML", ordem: 3 },
        { insumoId: embalagem("Marmita com tampa"), quantidade: 1, unidade: "UN", ordem: 4 },
        { insumoId: embalagem("Sacola kraft"), quantidade: 1, unidade: "UN", ordem: 5 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 6 },
      ],
    },
    {
      nome: PRODUTOS.panquecaDeBanana,
      descricao: "Panqueca de banana e aveia com pasta de amendoim e morango. Porção de 240 g.",
      tipo: "DOCE",
      categoriaId: categoriaLanches.id,
      rotuloUnidadeVenda: "porção",
      tempoPreparoMin: 10,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 1790,
      ativo: true,
      pesoLiquidoG: 240,
      porcaoQuantidade: 240,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 pote",
      exibirNutricional: true,
      itens: [
        { receitaId: receita("Panqueca de banana com aveia"), quantidade: 180, unidade: "G", ordem: 0 },
        { insumoId: embalagem("Pasta de amendoim integral"), quantidade: 15, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Morango"), quantidade: 30, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Pote para sobremesa"), quantidade: 1, unidade: "UN", ordem: 3 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 4 },
      ],
    },
    {
      nome: PRODUTOS.iogurteComGranola,
      descricao: "Iogurte natural com granola caseira, banana e morango. Porção de 260 g.",
      tipo: "DOCE",
      categoriaId: categoriaLanches.id,
      rotuloUnidadeVenda: "pote",
      tempoPreparoMin: 5,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 1590,
      ativo: true,
      pesoLiquidoG: 260,
      porcaoQuantidade: 260,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 pote",
      exibirNutricional: true,
      itens: [
        { insumoId: embalagem("Iogurte natural integral"), quantidade: 150, unidade: "G", ordem: 0 },
        { receitaId: receita("Granola caseira"), quantidade: 30, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Banana prata"), quantidade: 50, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Morango"), quantidade: 30, unidade: "G", ordem: 3 },
        { insumoId: embalagem("Pote para sobremesa"), quantidade: 1, unidade: "UN", ordem: 4 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 5 },
      ],
    },
    {
      nome: PRODUTOS.sucoVerde,
      descricao: "Suco verde de laranja, folhas, banana e gengibre, copo de 400 ml.",
      tipo: "BEBIDA",
      categoriaId: categoriaBebidas.id,
      rotuloUnidadeVenda: "copo",
      tempoPreparoMin: 5,
      validadeDias: 2,
      margemAlvoPercent: 55,
      precoVendaCentavos: 1290,
      ativo: true,
      pesoLiquidoG: 400,
      porcaoQuantidade: 400,
      porcaoUnidade: "ML",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 copo 400 ml",
      exibirNutricional: true,
      itens: [
        { receitaId: receita("Suco verde detox"), quantidade: 400, unidade: "ML", ordem: 0 },
        { insumoId: embalagem("Copo para suco com tampa"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 2 },
      ],
    },
    {
      nome: PRODUTOS.tofuComQuinoa,
      descricao: "Tofu grelhado com quinoa colorida e mix de folhas. Prato de 360 g.",
      tipo: "MARMITA",
      categoriaId: categoriaMarmitas.id,
      rotuloUnidadeVenda: "marmita",
      tempoPreparoMin: 15,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 2690,
      ativo: true,
      pesoLiquidoG: 360,
      porcaoQuantidade: 360,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 marmita",
      exibirNutricional: true,
      itens: [
        { receitaId: receita("Tofu grelhado"), quantidade: 150, unidade: "G", ordem: 0 },
        { receitaId: receita("Quinoa colorida"), quantidade: 120, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Mix de folhas"), quantidade: 40, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Marmita com tampa"), quantidade: 1, unidade: "UN", ordem: 3 },
        { insumoId: embalagem("Sacola kraft"), quantidade: 1, unidade: "UN", ordem: 4 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 5 },
      ],
    },
    {
      nome: PRODUTOS.overnightOats,
      descricao: "Aveia hidratada no leite de amêndoas com iogurte, banana, chia e morango. Pote de 300 g.",
      tipo: "DOCE",
      categoriaId: categoriaLanches.id,
      rotuloUnidadeVenda: "pote",
      tempoPreparoMin: 5,
      validadeDias: 3,
      margemAlvoPercent: 55,
      precoVendaCentavos: 1490,
      ativo: true,
      pesoLiquidoG: 300,
      porcaoQuantidade: 300,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 pote",
      exibirNutricional: true,
      itens: [
        { insumoId: embalagem("Aveia em flocos"), quantidade: 40, unidade: "G", ordem: 0 },
        { insumoId: embalagem("Iogurte natural integral"), quantidade: 120, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Leite de amêndoas"), quantidade: 60, unidade: "ML", ordem: 2 },
        { insumoId: embalagem("Banana prata"), quantidade: 60, unidade: "G", ordem: 3 },
        { insumoId: embalagem("Semente de chia"), quantidade: 8, unidade: "G", ordem: 4 },
        { insumoId: embalagem("Morango"), quantidade: 20, unidade: "G", ordem: 5 },
        { insumoId: embalagem("Pote para sobremesa"), quantidade: 1, unidade: "UN", ordem: 6 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 7 },
      ],
    },
    {
      nome: PRODUTOS.sanduicheIntegral,
      descricao: "Sanduíche de pão integral com frango grelhado, cottage, tomate-cereja e folhas. 280 g.",
      tipo: "SALGADO",
      categoriaId: categoriaLanches.id,
      rotuloUnidadeVenda: "sanduíche",
      tempoPreparoMin: 10,
      validadeDias: 2,
      margemAlvoPercent: 55,
      precoVendaCentavos: 1990,
      ativo: true,
      pesoLiquidoG: 280,
      porcaoQuantidade: 280,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 sanduíche",
      exibirNutricional: true,
      itens: [
        { insumoId: embalagem("Pão integral"), quantidade: 80, unidade: "G", ordem: 0 },
        { receitaId: receita("Frango grelhado"), quantidade: 100, unidade: "G", ordem: 1 },
        { insumoId: embalagem("Queijo cottage"), quantidade: 30, unidade: "G", ordem: 2 },
        { insumoId: embalagem("Tomate-cereja"), quantidade: 30, unidade: "G", ordem: 3 },
        { insumoId: embalagem("Mix de folhas"), quantidade: 20, unidade: "G", ordem: 4 },
        { insumoId: embalagem("Sacola kraft"), quantidade: 1, unidade: "UN", ordem: 5 },
        { insumoId: embalagem("Etiqueta adesiva"), quantidade: 1, unidade: "UN", ordem: 6 },
      ],
    },
  ]

  const ids = new Map<string, string>()
  for (const produto of produtos) ids.set(produto.nome, await salvarProduto(tenantId, userId, produto))
  return ids
}

/** Cria insumos, compra, receitas e produtos fit. Idempotente. */
export async function semearCatalogoFit(tenantId: string, userId: string) {
  const insumosFit = await semearInsumosFit(tenantId)
  await semearEstoqueFit(tenantId, userId)

  const insumos = await mapaDeInsumos(tenantId)
  for (const [nome, id] of insumosFit) insumos.set(nome, id)

  const receitas = await criarReceitasFit(tenantId, userId, insumos)
  const produtos = await criarProdutosFit(tenantId, userId, insumos, receitas)
  return { insumos: insumosFit.size, receitas, produtos }
}

export type ResultadoCatalogoFit = Awaited<ReturnType<typeof semearCatalogoFit>>
