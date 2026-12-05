/* eslint-disable max-lines -- tabela de dados do seed; a lógica de gravação fica no fim do arquivo. */
import "dotenv/config"

import { hashSync } from "bcryptjs"
import { createHash } from "node:crypto"

import { hojeNoFuso, somarDias, type ISODateString } from "../../lib/domain/datas"
import type { StatusPedido, TipoOperacao } from "../../lib/generated/prisma/enums"
import { prisma } from "../../lib/prisma"
import type { DadosProduto } from "../../lib/schemas/produto"
import { esquemaCriarPedido } from "../../lib/schemas/pedido"
import { registrarCompra } from "../../lib/services/compras-registradas"
import { recalcularProdutoNutricional, recalcularReceitaNutricional } from "../../lib/services/nutricao"
import { aplicarPadroesDoTenant } from "../../lib/services/onboarding"
import { registrarPagamento } from "../../lib/services/pagamentos-de-pedido"
import { cancelarPedido, criarPedido, transicionarStatus } from "../../lib/services/pedidos"
import { garantirCatalogoNutricional } from "../../lib/services/plataforma/catalogo-nutricional"
import {
  ativarModulos,
  gravarInsumoDemo,
  obterCategoria,
  obterFornecedor,
  salvarProduto,
  salvarReceita,
  semearEstoqueInicial,
  SENHA_DE_DESENVOLVIMENTO,
  type InsumoDemo,
} from "./apoio"

export type ConfiguracaoSeedDemo = {
  email: string
  nomeDoUsuario: string
  negocio: string
  slug: string
  tipoOperacao: TipoOperacao
  fornecedorPrincipal: string
  fornecedores: {
    distribuidora: string
    hortifruti: string
    carnes: string
    embalagens: string
  }
  marcaDoSeed: string
  /** Quando ausente, usa SEED_DEMO_SENHA ou a senha de desenvolvimento. */
  senha?: string
}

export const CONFIGURACAO_SEED_GERAL: ConfiguracaoSeedDemo = {
  email: "demo@pratio.local",
  nomeDoUsuario: "Demo",
  negocio: "Cozinha Demo",
  slug: "cozinha-demo",
  tipoOperacao: "OUTRO",
  fornecedorPrincipal: "Distribuidora Demo (seed)",
  fornecedores: {
    distribuidora: "Distribuidora Demo (seed)",
    hortifruti: "Hortifruti Demo (seed)",
    carnes: "Carnes Demo (seed)",
    embalagens: "Embalagens Demo (seed)",
  },
  marcaDoSeed: "[SEED GERAL]",
}

const DATA_DA_COMPRA: ISODateString = "2026-12-02"
const ID_DA_COMPRA = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e"

/** Mantém os IDs históricos do seed geral e gera IDs determinísticos para outros tenants. */
function idDeCompraDoSeed(config: ConfiguracaoSeedDemo, idBase: string) {
  if (config.slug === CONFIGURACAO_SEED_GERAL.slug) return idBase
  const hex = createHash("sha1").update(`${config.slug}:${idBase}`).digest("hex")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

const CATEGORIAS = {
  graos: "Grãos e massas",
  carnes: "Carnes e peixes",
  vegetais: "Vegetais e legumes",
  farinhas: "Farinhas e açúcares",
  laticinios: "Laticínios e ovos",
  gorduras: "Gorduras e óleos",
  chocolates: "Chocolates e coberturas",
  temperos: "Temperos e condimentos",
  embalagens: "Embalagens",
  produtos: "Bolos e doces",
  refeicoes: "Refeições",
  bebidas: "Bebidas",
} as const

const ORDEM_DAS_CATEGORIAS: Record<string, number> = {
  [CATEGORIAS.graos]: 1,
  [CATEGORIAS.carnes]: 2,
  [CATEGORIAS.vegetais]: 3,
  [CATEGORIAS.farinhas]: 4,
  [CATEGORIAS.laticinios]: 5,
  [CATEGORIAS.gorduras]: 6,
  [CATEGORIAS.chocolates]: 7,
  [CATEGORIAS.temperos]: 8,
  [CATEGORIAS.embalagens]: 9,
}

/**
 * Catálogo enxuto de matérias-primas comuns a docerias, marmitarias e cozinhas em geral.
 * Valores por 100 g da base crua, referência USDA FoodData Central (SR Legacy), domínio público.
 * Nutrientes não analisados na fonte ficam como TRACO, não como zero.
 */
const INSUMOS: InsumoDemo[] = [
  {
    chave: "farinhaDeTrigo",
    nome: "Farinha de trigo",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.farinhas,
    unidadeBase: "G",
    embalagemQtde: 5000,
    embalagemPrecoCentavos: 2290,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 1000,
    alergenicos: ["TRIGO", "GLUTEN"],
    nutricao: {
      calorias: 364, proteinas: 10.33, carboidratos: 76.31, acucares_totais: 0.27,
      acucares_adicionados: 0, gorduras: 0.98, gorduras_saturadas: 0.155, gorduras_trans: 0,
      fibras: 2.7, sodio: 2, vitamina_e: 0.06, vitamina_b1: 0.785, vitamina_b2: 0.494,
      vitamina_b3: 5.904, vitamina_b6: 0.044, vitamina_b9: 185, calcio: 15, ferro: 4.64,
      magnesio: 22, zinco: 0.7, potassio: 107,
    },
  },
  {
    chave: "acucarRefinado",
    nome: "Açúcar refinado",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.farinhas,
    unidadeBase: "G",
    embalagemQtde: 5000,
    embalagemPrecoCentavos: 2190,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 1000,
    alergenicos: [],
    nutricao: {
      calorias: 387, proteinas: 0, carboidratos: 99.98, acucares_totais: 99.8,
      acucares_adicionados: 99.8, gorduras: 0, gorduras_saturadas: 0, gorduras_trans: 0,
      fibras: 0, sodio: 1, calcio: 1, ferro: 0.01, potassio: 2,
    },
  },
  {
    chave: "acucarMascavo",
    nome: "Açúcar mascavo",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.farinhas,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 1290,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 380, proteinas: 0.12, carboidratos: 98.09, acucares_totais: 97.02,
      acucares_adicionados: 97.02, gorduras: 0, gorduras_saturadas: 0, gorduras_trans: 0,
      fibras: 0, sodio: 28, calcio: 83, ferro: 0.71, magnesio: 9, potassio: 133,
    },
  },
  {
    chave: "amidoDeMilho",
    nome: "Amido de milho",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.farinhas,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 690,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 250,
    alergenicos: [],
    nutricao: {
      calorias: 381, proteinas: 0.26, carboidratos: 91.27, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 0.05, gorduras_saturadas: 0.009, gorduras_trans: 0,
      fibras: 0.9, sodio: 9, calcio: 2, ferro: 0.47, potassio: 3,
    },
  },
  {
    chave: "fermentoQuimico",
    nome: "Fermento em pó químico",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.farinhas,
    unidadeBase: "G",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 390,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 50,
    alergenicos: [],
    nutricao: {
      calorias: 53, proteinas: 0, carboidratos: 27.7, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 0, gorduras_saturadas: 0, gorduras_trans: 0,
      fibras: 0, sodio: 10600, calcio: 5876, ferro: 11.09, potassio: 201,
    },
  },
  {
    chave: "fermentoBiologico",
    nome: "Fermento biológico seco",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.farinhas,
    unidadeBase: "G",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 450,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 50,
    alergenicos: [],
    nutricao: {
      calorias: 325, proteinas: 40.44, carboidratos: 41.22, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 7.61, gorduras_saturadas: 1.001, gorduras_trans: 0,
      fibras: 26.9, sodio: 51, calcio: 30, ferro: 2.17, magnesio: 54, zinco: 7.9, potassio: 955,
    },
  },
  {
    chave: "leiteIntegral",
    nome: "Leite integral",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.laticinios,
    unidadeBase: "ML",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 599,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 1000,
    alergenicos: ["LEITE", "LACTOSE"],
    nutricao: {
      calorias: 61, proteinas: 3.15, carboidratos: 4.8, acucares_totais: 5.05,
      acucares_adicionados: 0, gorduras: 3.25, gorduras_saturadas: 1.865, gorduras_trans: 0,
      fibras: 0, sodio: 43, vitamina_a: 46, vitamina_d: 1.3, vitamina_b2: 0.169,
      vitamina_b12: 0.45, calcio: 113, ferro: 0.03, magnesio: 10, zinco: 0.4, potassio: 132,
    },
  },
  {
    chave: "leiteCondensado",
    nome: "Leite condensado",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.laticinios,
    unidadeBase: "G",
    embalagemQtde: 395,
    embalagemPrecoCentavos: 649,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: ["LEITE", "LACTOSE"],
    nutricao: {
      calorias: 321, proteinas: 7.91, carboidratos: 54.4, acucares_totais: 54.4,
      acucares_adicionados: 54.4, gorduras: 8.7, gorduras_saturadas: 5.49, gorduras_trans: 0,
      fibras: 0, sodio: 127, calcio: 284, ferro: 0.19, magnesio: 26, zinco: 0.94, potassio: 371,
    },
  },
  {
    chave: "cremeDeLeite",
    nome: "Creme de leite",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.laticinios,
    unidadeBase: "G",
    embalagemQtde: 200,
    embalagemPrecoCentavos: 429,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 100,
    alergenicos: ["LEITE", "LACTOSE"],
    nutricao: {
      calorias: 340, proteinas: 2.84, carboidratos: 2.79, acucares_totais: 2.92,
      acucares_adicionados: 0, gorduras: 36.08, gorduras_saturadas: 22.4, gorduras_trans: 0,
      fibras: 0, sodio: 38, vitamina_a: 411, calcio: 66, ferro: 0.02, potassio: 95,
    },
  },
  {
    chave: "manteiga",
    nome: "Manteiga sem sal",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.laticinios,
    unidadeBase: "G",
    embalagemQtde: 200,
    embalagemPrecoCentavos: 990,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 100,
    alergenicos: ["LEITE", "LACTOSE"],
    nutricao: {
      calorias: 717, proteinas: 0.85, carboidratos: 0.06, acucares_totais: 0.06,
      acucares_adicionados: 0, gorduras: 81.11, gorduras_saturadas: 50.489, gorduras_trans: 0,
      fibras: 0, sodio: 11, vitamina_a: 684, calcio: 24, ferro: 0.02, potassio: 24,
    },
  },
  {
    chave: "ovos",
    nome: "Ovos",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.laticinios,
    unidadeBase: "G",
    embalagemQtde: 600,
    embalagemPrecoCentavos: 1200,
    fatorCorrecao: 1.1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: ["OVO"],
    nutricao: {
      calorias: 143, proteinas: 12.56, carboidratos: 0.72, acucares_totais: 0.37,
      acucares_adicionados: 0, gorduras: 9.51, gorduras_saturadas: 3.13, gorduras_trans: 0.04,
      fibras: 0, sodio: 142, vitamina_a: 160, vitamina_d: 2, vitamina_e: 1.05,
      vitamina_b1: 0.04, vitamina_b2: 0.46, vitamina_b3: 0.08, vitamina_b6: 0.17,
      vitamina_b9: 47, vitamina_b12: 0.89, calcio: 56, ferro: 1.75, magnesio: 12,
      zinco: 1.29, potassio: 138,
    },
  },
  {
    chave: "mussarela",
    nome: "Queijo mussarela",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.laticinios,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 4990,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: ["LEITE", "LACTOSE"],
    nutricao: {
      calorias: 280, proteinas: 27.5, carboidratos: 3.1, acucares_totais: 1.2,
      acucares_adicionados: 0, gorduras: 17, gorduras_saturadas: 10.7, gorduras_trans: 0.9,
      fibras: 0, sodio: 627, vitamina_a: 180, vitamina_b2: 0.3, vitamina_b12: 1.1,
      calcio: 505, ferro: 0.4, magnesio: 24, zinco: 3.5, potassio: 76,
    },
  },
  {
    chave: "oleo",
    nome: "Óleo de soja",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.gorduras,
    unidadeBase: "ML",
    embalagemQtde: 900,
    embalagemPrecoCentavos: 1200,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: ["SOJA"],
    nutricao: {
      calorias: 884, proteinas: 0, carboidratos: 0, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 100, gorduras_saturadas: 15.65, gorduras_trans: 0,
      fibras: 0, sodio: 0, vitamina_e: 8.18, ferro: 0.02, zinco: 0.01,
    },
  },
  {
    chave: "chocolateEmPo",
    nome: "Chocolate em pó 50%",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.chocolates,
    unidadeBase: "G",
    embalagemQtde: 200,
    embalagemPrecoCentavos: 890,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 100,
    alergenicos: ["SOJA"],
    nutricao: {
      calorias: 228, proteinas: 19.6, carboidratos: 57.9, acucares_totais: 1.75,
      acucares_adicionados: 0, gorduras: 13.7, gorduras_saturadas: 8.07, gorduras_trans: 0,
      fibras: 33.2, sodio: 21, calcio: 128, ferro: 13.86, magnesio: 499, zinco: 6.81, potassio: 1524,
    },
  },
  {
    chave: "chocolateMeioAmargo",
    nome: "Chocolate meio amargo",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.chocolates,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 3490,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: ["SOJA", "LEITE"],
    nutricao: {
      calorias: 579, proteinas: 7.79, carboidratos: 45.9, acucares_totais: 36.7,
      acucares_adicionados: 36.7, gorduras: 38.31, gorduras_saturadas: 22.03, gorduras_trans: 0,
      fibras: 10.9, sodio: 20, calcio: 73, ferro: 11.9, magnesio: 228, zinco: 3.31, potassio: 715,
    },
  },
  {
    chave: "cocoRalado",
    nome: "Coco ralado",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.chocolates,
    unidadeBase: "G",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 590,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 50,
    alergenicos: [],
    nutricao: {
      calorias: 660, proteinas: 6.88, carboidratos: 23.65, acucares_totais: 7.35,
      acucares_adicionados: 0, gorduras: 64.53, gorduras_saturadas: 57.218, gorduras_trans: 0,
      fibras: 16.3, sodio: 37, calcio: 14, ferro: 3.39, magnesio: 90, zinco: 1.5, potassio: 543,
    },
  },
  {
    chave: "essenciaBaunilha",
    nome: "Essência de baunilha",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.temperos,
    unidadeBase: "ML",
    embalagemQtde: 30,
    embalagemPrecoCentavos: 350,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 10,
    alergenicos: [],
    nutricao: {
      calorias: 288, proteinas: 0.06, carboidratos: 12.65, acucares_totais: 12.65,
      acucares_adicionados: 12.65, gorduras: 0.06, gorduras_saturadas: 0.01, gorduras_trans: 0,
      fibras: 0, sodio: 9, calcio: 11, ferro: 0.12, potassio: 148,
    },
  },
  {
    chave: "sal",
    nome: "Sal refinado",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.temperos,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 300,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {
      calorias: 0, proteinas: 0, carboidratos: 0, acucares_totais: 0, acucares_adicionados: 0,
      gorduras: 0, gorduras_saturadas: 0, gorduras_trans: 0, fibras: 0, sodio: 38758,
      calcio: 24, ferro: 0.33, magnesio: 1, zinco: 0.1, potassio: 8,
    },
  },
  {
    chave: "arroz",
    nome: "Arroz branco",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.graos,
    unidadeBase: "G",
    embalagemQtde: 5000,
    embalagemPrecoCentavos: 2500,
    fatorCorrecao: 1,
    fatorCoccao: 2.5,
    estoqueMinimo: 1000,
    alergenicos: [],
    nutricao: {
      calorias: 365, proteinas: 7.13, carboidratos: 79.95, acucares_totais: 0.12,
      acucares_adicionados: 0, gorduras: 0.66, gorduras_saturadas: 0.18, gorduras_trans: 0,
      fibras: 1.3, sodio: 5, vitamina_e: 0.11, vitamina_b1: 0.07, vitamina_b2: 0.049,
      vitamina_b3: 1.6, vitamina_b6: 0.164, vitamina_b9: 8, calcio: 28, ferro: 0.8,
      magnesio: 25, zinco: 1.09, potassio: 115,
    },
  },
  {
    chave: "feijao",
    nome: "Feijão carioca",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.graos,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 900,
    fatorCorrecao: 1,
    fatorCoccao: 2.5,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 347, proteinas: 21.42, carboidratos: 62.55, acucares_totais: 2.11,
      acucares_adicionados: 0, gorduras: 1.23, gorduras_saturadas: 0.235, gorduras_trans: 0,
      fibras: 15.5, sodio: 12, vitamina_e: 0.21, vitamina_b1: 0.713, vitamina_b2: 0.212,
      vitamina_b3: 1.174, vitamina_b6: 0.474, vitamina_b9: 525, calcio: 113, ferro: 5.07,
      magnesio: 176, zinco: 2.28, potassio: 1393,
    },
  },
  {
    chave: "macarrao",
    nome: "Macarrão espaguete",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.graos,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 500,
    fatorCorrecao: 1,
    fatorCoccao: 2.2,
    estoqueMinimo: 250,
    alergenicos: ["TRIGO", "GLUTEN"],
    nutricao: {
      calorias: 371, proteinas: 13.04, carboidratos: 74.67, acucares_totais: 2.67,
      acucares_adicionados: 0, gorduras: 1.51, gorduras_saturadas: 0.28, gorduras_trans: 0,
      fibras: 3.2, sodio: 6, vitamina_e: 0.06, vitamina_b1: 0.89, vitamina_b2: 0.4,
      vitamina_b3: 7.29, vitamina_b6: 0.14, vitamina_b9: 18, calcio: 21, ferro: 1.3,
      magnesio: 53, zinco: 1.12, potassio: 223,
    },
  },
  {
    chave: "massaDeLasanha",
    nome: "Massa para lasanha",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.graos,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 900,
    fatorCorrecao: 1,
    fatorCoccao: 2.2,
    estoqueMinimo: 250,
    alergenicos: ["TRIGO", "GLUTEN"],
    nutricao: {
      calorias: 371, proteinas: 13.04, carboidratos: 74.67, acucares_totais: 2.67,
      acucares_adicionados: 0, gorduras: 1.51, gorduras_saturadas: 0.28, gorduras_trans: 0,
      fibras: 3.2, sodio: 6, vitamina_e: 0.06, vitamina_b1: 0.89, vitamina_b2: 0.4,
      vitamina_b3: 7.29, vitamina_b6: 0.14, vitamina_b9: 18, calcio: 21, ferro: 1.3,
      magnesio: 53, zinco: 1.12, potassio: 223,
    },
  },
  {
    chave: "batataPalha",
    nome: "Batata palha",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.graos,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 1190,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {
      calorias: 526, proteinas: 6.5, carboidratos: 58.1, acucares_totais: 1.2,
      acucares_adicionados: 0, gorduras: 30.2, gorduras_saturadas: 8.4, gorduras_trans: 0.2,
      fibras: 4.8, sodio: 620, vitamina_c: 12, calcio: 24, ferro: 1.8,
      magnesio: 40, zinco: 0.9, potassio: 900,
    },
  },
  {
    chave: "frango",
    nome: "Peito de frango",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.carnes,
    unidadeBase: "G",
    embalagemQtde: 2000,
    embalagemPrecoCentavos: 3600,
    fatorCorrecao: 1.05,
    fatorCoccao: 0.75,
    estoqueMinimo: 1000,
    alergenicos: [],
    nutricao: {
      calorias: 120, proteinas: 22.5, carboidratos: 0, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 2.62, gorduras_saturadas: 0.563, gorduras_trans: 0.01,
      fibras: 0, sodio: 45, vitamina_a: 9, vitamina_d: 0.1, vitamina_e: 0.22,
      vitamina_b1: 0.07, vitamina_b2: 0.12, vitamina_b3: 10.6, vitamina_b6: 0.6,
      vitamina_b9: 4, vitamina_b12: 0.21, calcio: 5, ferro: 0.74, magnesio: 28,
      zinco: 0.68, potassio: 334,
    },
  },
  {
    chave: "carneMoida",
    nome: "Carne moída (patinho)",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.carnes,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 4000,
    fatorCorrecao: 1.02,
    fatorCoccao: 0.75,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 176, proteinas: 20, carboidratos: 0, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 10, gorduras_saturadas: 3.8, gorduras_trans: 0.5,
      fibras: 0, sodio: 66, vitamina_e: 0.17, vitamina_d: 0.1, vitamina_b1: 0.04,
      vitamina_b2: 0.15, vitamina_b3: 4.8, vitamina_b6: 0.36, vitamina_b9: 6,
      vitamina_b12: 2.1, calcio: 12, ferro: 2.5, magnesio: 20, zinco: 4.8, potassio: 318,
    },
  },
  {
    chave: "acem",
    nome: "Acém bovino",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.carnes,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 3990,
    fatorCorrecao: 1.02,
    fatorCoccao: 0.75,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 125, proteinas: 21.52, carboidratos: 0, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 3.9, gorduras_saturadas: 1.4, gorduras_trans: 0.1,
      fibras: 0, sodio: 74, vitamina_b1: 0.06, vitamina_b2: 0.14, vitamina_b3: 4.2,
      vitamina_b6: 0.5, vitamina_b12: 2, calcio: 15, ferro: 2.2, magnesio: 20,
      zinco: 4, potassio: 330,
    },
  },
  {
    chave: "tilapia",
    nome: "Tilápia",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.carnes,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 2990,
    fatorCorrecao: 1.05,
    fatorCoccao: 0.8,
    estoqueMinimo: 500,
    alergenicos: ["PEIXE"],
    nutricao: {
      calorias: 96, proteinas: 20.08, carboidratos: 0, acucares_totais: 0,
      acucares_adicionados: 0, gorduras: 1.7, gorduras_saturadas: 0.585, gorduras_trans: 0.05,
      fibras: 0, sodio: 52, vitamina_e: 0.57, vitamina_b3: 3.9, vitamina_b6: 0.12,
      vitamina_b9: 9, vitamina_b12: 1.58, calcio: 10, ferro: 0.56, magnesio: 27,
      zinco: 0.33, potassio: 302,
    },
  },
  {
    chave: "abobrinha",
    nome: "Abobrinha",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 790,
    fatorCorrecao: 1.1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: [],
    nutricao: {
      calorias: 17, proteinas: 1.21, carboidratos: 3.11, acucares_totais: 2.5,
      acucares_adicionados: 0, gorduras: 0.32, gorduras_saturadas: 0.084, gorduras_trans: 0,
      fibras: 1, sodio: 8, vitamina_a: 10, vitamina_c: 17.9, vitamina_b6: 0.16,
      vitamina_b9: 24, calcio: 16, ferro: 0.37, magnesio: 18, zinco: 0.32, potassio: 261,
    },
  },
  {
    chave: "cenoura",
    nome: "Cenoura",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 690,
    fatorCorrecao: 1.1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: [],
    nutricao: {
      calorias: 41, proteinas: 0.93, carboidratos: 9.58, acucares_totais: 4.74,
      acucares_adicionados: 0, gorduras: 0.24, gorduras_saturadas: 0.037, gorduras_trans: 0,
      fibras: 2.8, sodio: 69, vitamina_a: 835, vitamina_c: 5.9, vitamina_e: 0.66,
      vitamina_b1: 0.066, vitamina_b2: 0.058, vitamina_b3: 0.983, vitamina_b6: 0.138,
      vitamina_b9: 19, calcio: 33, ferro: 0.3, magnesio: 12, zinco: 0.24, potassio: 320,
    },
  },
  {
    chave: "batata",
    nome: "Batata",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 650,
    fatorCorrecao: 1.15,
    fatorCoccao: 1,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 77, proteinas: 2.05, carboidratos: 17.49, acucares_totais: 0.82,
      acucares_adicionados: 0, gorduras: 0.09, gorduras_saturadas: 0.025, gorduras_trans: 0,
      fibras: 2.1, sodio: 6, vitamina_c: 19.7, vitamina_b1: 0.081, vitamina_b2: 0.032,
      vitamina_b3: 1.061, vitamina_b6: 0.298, vitamina_b9: 15, calcio: 12, ferro: 0.81,
      magnesio: 23, zinco: 0.3, potassio: 425,
    },
  },
  {
    chave: "batataDoce",
    nome: "Batata-doce",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 590,
    fatorCorrecao: 1.1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: [],
    nutricao: {
      calorias: 86, proteinas: 1.57, carboidratos: 20.12, acucares_totais: 4.18,
      acucares_adicionados: 0, gorduras: 0.05, gorduras_saturadas: 0.018, gorduras_trans: 0,
      fibras: 3, sodio: 55, vitamina_a: 709, vitamina_c: 2.4, vitamina_e: 0.26,
      vitamina_b1: 0.078, vitamina_b2: 0.061, vitamina_b3: 0.557, vitamina_b6: 0.209,
      vitamina_b9: 11, calcio: 30, ferro: 0.61, magnesio: 25, zinco: 0.3, potassio: 337,
    },
  },
  {
    chave: "tomate",
    nome: "Tomate",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 800,
    fatorCorrecao: 1.05,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: [],
    nutricao: {
      calorias: 18, proteinas: 0.88, carboidratos: 3.89, acucares_totais: 2.63,
      acucares_adicionados: 0, gorduras: 0.2, gorduras_saturadas: 0.028, gorduras_trans: 0,
      fibras: 1.2, sodio: 5, vitamina_a: 42, vitamina_c: 13.7, vitamina_e: 0.54,
      vitamina_b1: 0.037, vitamina_b2: 0.019, vitamina_b3: 0.594, vitamina_b6: 0.08,
      vitamina_b9: 15, calcio: 10, ferro: 0.27, magnesio: 11, zinco: 0.17, potassio: 237,
    },
  },
  {
    chave: "cebola",
    nome: "Cebola",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 700,
    fatorCorrecao: 1.1,
    fatorCoccao: 1,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 40, proteinas: 1.1, carboidratos: 9.34, acucares_totais: 4.24,
      acucares_adicionados: 0, gorduras: 0.1, gorduras_saturadas: 0.042, gorduras_trans: 0,
      fibras: 1.7, sodio: 4, vitamina_c: 7.4, vitamina_e: 0.02, vitamina_b1: 0.046,
      vitamina_b2: 0.027, vitamina_b3: 0.116, vitamina_b6: 0.12, vitamina_b9: 19,
      calcio: 23, ferro: 0.21, magnesio: 10, zinco: 0.17, potassio: 146,
    },
  },
  {
    chave: "alho",
    nome: "Alho",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 200,
    embalagemPrecoCentavos: 600,
    fatorCorrecao: 1.15,
    fatorCoccao: 1,
    estoqueMinimo: 50,
    alergenicos: [],
    nutricao: {
      calorias: 149, proteinas: 6.36, carboidratos: 33.06, acucares_totais: 1,
      acucares_adicionados: 0, gorduras: 0.5, gorduras_saturadas: 0.089, gorduras_trans: 0,
      fibras: 2.1, sodio: 17, vitamina_c: 31.2, vitamina_e: 0.08, vitamina_b1: 0.2,
      vitamina_b2: 0.11, vitamina_b3: 0.7, vitamina_b6: 1.235, vitamina_b9: 3,
      calcio: 181, ferro: 1.7, magnesio: 25, zinco: 1.16, potassio: 401,
    },
  },
  {
    chave: "pimentao",
    nome: "Pimentão verde",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 690,
    fatorCorrecao: 1.2,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {
      calorias: 20, proteinas: 0.86, carboidratos: 4.64, acucares_totais: 2.4,
      acucares_adicionados: 0, gorduras: 0.17, gorduras_saturadas: 0.058, gorduras_trans: 0,
      fibras: 1.7, sodio: 3, vitamina_a: 18, vitamina_c: 80.4, vitamina_e: 0.37,
      vitamina_b1: 0.057, vitamina_b2: 0.028, vitamina_b3: 0.48, vitamina_b6: 0.224,
      vitamina_b9: 10, calcio: 10, ferro: 0.34, magnesio: 10, zinco: 0.13, potassio: 175,
    },
  },
  {
    chave: "brocolis",
    nome: "Brócolis",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 890,
    fatorCorrecao: 1.3,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {
      calorias: 34, proteinas: 2.82, carboidratos: 6.64, acucares_totais: 1.7,
      acucares_adicionados: 0, gorduras: 0.37, gorduras_saturadas: 0.039, gorduras_trans: 0,
      fibras: 2.6, sodio: 33, vitamina_a: 31, vitamina_c: 89.2, vitamina_e: 0.78,
      vitamina_b1: 0.071, vitamina_b2: 0.117, vitamina_b3: 0.639, vitamina_b6: 0.175,
      vitamina_b9: 63, calcio: 47, ferro: 0.73, magnesio: 21, zinco: 0.41, potassio: 316,
    },
  },
  {
    chave: "alface",
    nome: "Alface",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 500,
    embalagemPrecoCentavos: 450,
    fatorCorrecao: 1.2,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {
      calorias: 15, proteinas: 1.36, carboidratos: 2.87, acucares_totais: 0.78,
      acucares_adicionados: 0, gorduras: 0.15, gorduras_saturadas: 0.02, gorduras_trans: 0,
      fibras: 1.3, sodio: 28, vitamina_a: 370, vitamina_c: 9.2, vitamina_e: 0.22,
      vitamina_b1: 0.07, vitamina_b2: 0.08, vitamina_b3: 0.38, vitamina_b6: 0.09,
      vitamina_b9: 38, calcio: 36, ferro: 0.86, magnesio: 13, zinco: 0.18, potassio: 194,
    },
  },
  {
    chave: "pepino",
    nome: "Pepino",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 590,
    fatorCorrecao: 1.1,
    fatorCoccao: 1,
    estoqueMinimo: 300,
    alergenicos: [],
    nutricao: {
      calorias: 15, proteinas: 0.65, carboidratos: 3.63, acucares_totais: 1.67,
      acucares_adicionados: 0, gorduras: 0.11, gorduras_saturadas: 0.04, gorduras_trans: 0,
      fibras: 0.5, sodio: 2, vitamina_a: 5, vitamina_c: 2.8, vitamina_e: 0.03,
      vitamina_b1: 0.03, vitamina_b2: 0.03, vitamina_b3: 0.1, vitamina_b6: 0.04,
      vitamina_b9: 7, calcio: 16, ferro: 0.28, magnesio: 13, zinco: 0.2, potassio: 147,
    },
  },
  {
    chave: "laranja",
    nome: "Laranja pera",
    tipo: "INGREDIENTE",
    categoria: CATEGORIAS.vegetais,
    unidadeBase: "G",
    embalagemQtde: 1000,
    embalagemPrecoCentavos: 450,
    fatorCorrecao: 1.5,
    fatorCoccao: 1,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {
      calorias: 47, proteinas: 0.94, carboidratos: 11.75, acucares_totais: 9.35,
      acucares_adicionados: 0, gorduras: 0.12, gorduras_saturadas: 0.015, gorduras_trans: 0,
      fibras: 2.4, sodio: 0, vitamina_a: 11, vitamina_c: 53.2, vitamina_e: 0.18,
      vitamina_b1: 0.087, vitamina_b2: 0.04, vitamina_b3: 0.282, vitamina_b6: 0.06,
      vitamina_b9: 30, calcio: 40, ferro: 0.1, magnesio: 10, zinco: 0.07, potassio: 181,
    },
  },
  {
    chave: "caixaDeBolo",
    nome: "Caixa para bolo",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 1,
    embalagemPrecoCentavos: 250,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 50,
    alergenicos: [],
    nutricao: {},
  },
  {
    chave: "potinhoDeDoce",
    nome: "Potinho para doce",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 1,
    embalagemPrecoCentavos: 45,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {},
  },
  {
    chave: "etiquetaAdesiva",
    nome: "Etiqueta adesiva",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 1,
    embalagemPrecoCentavos: 10,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 500,
    alergenicos: [],
    nutricao: {},
  },
  {
    chave: "marmitaComTampa",
    nome: "Marmita com tampa",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 12000,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {},
  },
  {
    chave: "sacolaKraft",
    nome: "Sacola kraft",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 8000,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {},
  },
  {
    chave: "copoComTampa",
    nome: "Copo para suco com tampa",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 10000,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {},
  },
  {
    chave: "poteDeSobremesa",
    nome: "Pote para sobremesa",
    tipo: "EMBALAGEM",
    categoria: CATEGORIAS.embalagens,
    unidadeBase: "UN",
    embalagemQtde: 100,
    embalagemPrecoCentavos: 9000,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    estoqueMinimo: 200,
    alergenicos: [],
    nutricao: {},
  },
]

async function garantirTenantDemo(config: ConfiguracaoSeedDemo) {
  const senha = config.senha ?? process.env.SEED_DEMO_SENHA ?? SENHA_DE_DESENVOLVIMENTO
  const passwordHash = hashSync(senha, 10)
  const agora = new Date()
  const user = await prisma.user.upsert({
    where: { email: config.email },
    create: { email: config.email, nome: config.nomeDoUsuario, passwordHash, emailVerifiedAt: agora },
    update: {},
  })
  const enderecoDemo = {
    logradouro: "Rua do Seed",
    numero: "100",
    bairro: "Centro",
    cidade: "São Paulo",
    uf: "SP",
    cep: "01000-000",
  }
  const tenant = await prisma.tenant.upsert({
    where: { slug: config.slug },
    create: {
      nome: config.negocio,
      slug: config.slug,
      email: config.email,
      tipoOperacao: config.tipoOperacao,
      endereco: enderecoDemo,
      trialAteEm: new Date(agora.getTime() + 14 * 86_400_000),
    },
    update: { tipoOperacao: config.tipoOperacao, endereco: enderecoDemo },
  })
  await prisma.membership.upsert({
    where: { userId_tenantId: { userId: user.id, tenantId: tenant.id } },
    create: { userId: user.id, tenantId: tenant.id, papel: "DONO" },
    update: {},
  })
  await prisma.configFinanceira.upsert({ where: { tenantId: tenant.id }, create: { tenantId: tenant.id }, update: {} })
  await aplicarPadroesDoTenant(tenant.id, config.tipoOperacao)
  const marco = await prisma.auditLog.findFirst({
    where: { tenantId: tenant.id, entidade: "Tenant", entidadeId: tenant.id, acao: "ONBOARDING_CONCLUIDO" },
    select: { id: true },
  })
  if (!marco) {
    await prisma.auditLog.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        entidade: "Tenant",
        entidadeId: tenant.id,
        acao: "ONBOARDING_CONCLUIDO",
        depois: { eventoProduto: "onboarding_passo", canal: "SEED", passo: "CONCLUSAO", nome: config.negocio, slug: config.slug },
      },
    })
  }
  return { userId: user.id, tenantId: tenant.id }
}

async function semearInsumos(tenantId: string, fornecedorPrincipal: string) {
  await garantirCatalogoNutricional()
  const [nutrientes, fornecedor] = await Promise.all([
    prisma.nutriente.findMany({ orderBy: { ordem: "asc" }, select: { id: true, chave: true, unidade: true } }),
    obterFornecedor(tenantId, fornecedorPrincipal, "Distribuidora criada pelo seed de insumos gerais."),
  ])

  const ids = new Map<string, string>()
  for (const item of INSUMOS) {
    const categoria = await obterCategoria(tenantId, "INSUMO", item.categoria, ORDEM_DAS_CATEGORIAS[item.categoria] ?? 0)
    const id = await gravarInsumoDemo(tenantId, fornecedor.id, categoria.id, item, nutrientes)
    ids.set(item.chave, id)
  }
  return ids
}

async function semearReceitas(tenantId: string, userId: string, insumos: Map<string, string>) {
  const massaDeBolo = await salvarReceita(tenantId, userId, {
    nome: "Massa básica de bolo",
    descricao: "Massa amanteigada de bolo, base para bolos simples e recheados.",
    modoPreparo:
      "Bata a manteiga com o açúcar, acrescente os ovos um a um e alterne a farinha peneirada com o leite. Misture o fermento e a essência por último. Asse em forno preaquecido a 180 °C.",
    rendimentoQtde: 1100,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 50,
    validadeDias: 5,
    ativo: true,
    itens: [
      { insumoId: insumos.get("farinhaDeTrigo") as string, quantidade: 300, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("acucarRefinado") as string, quantidade: 250, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("manteiga") as string, quantidade: 180, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("ovos") as string, quantidade: 200, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("leiteIntegral") as string, quantidade: 200, unidade: "ML", quantidadeEhBruta: true, ordem: 4 },
      { insumoId: insumos.get("fermentoQuimico") as string, quantidade: 15, unidade: "G", quantidadeEhBruta: true, ordem: 5 },
      { insumoId: insumos.get("essenciaBaunilha") as string, quantidade: 5, unidade: "ML", quantidadeEhBruta: true, ordem: 6 },
    ],
  })

  const brigadeiro = await salvarReceita(tenantId, userId, {
    nome: "Brigadeiro tradicional",
    descricao: "Doce de leite condensado com chocolate em pó, rendimento para cerca de 30 unidades.",
    modoPreparo:
      "Misture o leite condensado, o chocolate em pó, a manteiga e o creme de leite. Cozinhe em fogo baixo até desgrudar do fundo da panela. Deixe esfriar e enrole.",
    rendimentoQtde: 540,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 30,
    validadeDias: 7,
    ativo: true,
    itens: [
      { insumoId: insumos.get("leiteCondensado") as string, quantidade: 395, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("chocolateEmPo") as string, quantidade: 40, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("manteiga") as string, quantidade: 15, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("cremeDeLeite") as string, quantidade: 120, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
    ],
  })

  const arroz = await salvarReceita(tenantId, userId, {
    nome: "Arroz branco cozido",
    descricao: "Arroz branco soltinho refogado com alho e cebola.",
    modoPreparo:
      "Refogue o alho e a cebola no óleo, acrescente o arroz lavado e refogue por 2 minutos. Cubra com água quente, ajuste o sal e cozinhe com a panela semiaberta até secar.",
    rendimentoQtde: 2550,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 30,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("arroz") as string, quantidade: 1000, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("oleo") as string, quantidade: 15, unidade: "ML", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("cebola") as string, quantidade: 30, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("alho") as string, quantidade: 10, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("sal") as string, quantidade: 8, unidade: "G", quantidadeEhBruta: true, ordem: 4 },
    ],
  })

  const feijao = await salvarReceita(tenantId, userId, {
    nome: "Feijão carioca cozido",
    descricao: "Feijão carioca cozido com caldo encorpado e temperos refogados.",
    modoPreparo:
      "Deixe o feijão de molho por 8 horas, descarte a água e cozinhe até ficar macio. Refogue alho e cebola no óleo, junte ao feijão, ajuste o sal e cozinhe mais 10 minutos.",
    rendimentoQtde: 1300,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 60,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("feijao") as string, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("oleo") as string, quantidade: 20, unidade: "ML", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("cebola") as string, quantidade: 30, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("alho") as string, quantidade: 10, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("sal") as string, quantidade: 8, unidade: "G", quantidadeEhBruta: true, ordem: 4 },
    ],
  })

  const frangoDesfiado = await salvarReceita(tenantId, userId, {
    nome: "Frango desfiado",
    descricao: "Peito de frango cozido e desfiado, temperado com alho e cebola.",
    modoPreparo:
      "Cozinhe o peito de frango com sal até ficar macio, escorra e desfie. Refogue o alho e a cebola no óleo, junte o frango desfiado e misture bem.",
    rendimentoQtde: 780,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 40,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("frango") as string, quantidade: 1000, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("oleo") as string, quantidade: 20, unidade: "ML", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("cebola") as string, quantidade: 30, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("alho") as string, quantidade: 10, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("sal") as string, quantidade: 5, unidade: "G", quantidadeEhBruta: true, ordem: 4 },
    ],
  })

  const carneMoidaRefogada = await salvarReceita(tenantId, userId, {
    nome: "Carne moída refogada",
    descricao: "Carne moída de patinho refogada com tomate, cebola e alho.",
    modoPreparo:
      "Refogue a cebola e o alho no óleo, acrescente a carne moída e cozinhe até dourar. Junte o tomate picado, ajuste o sal e cozinhe até o molho encorpar.",
    rendimentoQtde: 900,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 30,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("carneMoida") as string, quantidade: 1000, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("oleo") as string, quantidade: 20, unidade: "ML", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("cebola") as string, quantidade: 50, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("alho") as string, quantidade: 10, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("tomate") as string, quantidade: 100, unidade: "G", quantidadeEhBruta: true, ordem: 4 },
      { insumoId: insumos.get("sal") as string, quantidade: 6, unidade: "G", quantidadeEhBruta: true, ordem: 5 },
    ],
  })

  const macarraoComCarneMoida = await salvarReceita(tenantId, userId, {
    nome: "Macarrão com carne moída",
    descricao: "Macarrão espaguete ao molho de tomate com carne moída refogada.",
    modoPreparo:
      "Cozinhe o macarrão até ficar al dente. Refogue o tomate com cebola e alho, junte a carne moída refogada, ajuste o sal e misture o macarrão escorrido.",
    rendimentoQtde: 2250,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 45,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("macarrao") as string, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { subReceitaId: carneMoidaRefogada, quantidade: 900, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("tomate") as string, quantidade: 200, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("cebola") as string, quantidade: 30, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("alho") as string, quantidade: 5, unidade: "G", quantidadeEhBruta: true, ordem: 4 },
      { insumoId: insumos.get("oleo") as string, quantidade: 15, unidade: "ML", quantidadeEhBruta: true, ordem: 5 },
      { insumoId: insumos.get("sal") as string, quantidade: 5, unidade: "G", quantidadeEhBruta: true, ordem: 6 },
    ],
  })

  const molhoBranco = await salvarReceita(tenantId, userId, {
    nome: "Molho branco",
    descricao: "Molho branco cremoso de leite, manteiga e farinha, base para lasanha.",
    modoPreparo:
      "Derreta a manteiga, acrescente a farinha e misture até formar uma pasta. Adicione o leite aos poucos, mexendo sempre, até engrossar. Ajuste o sal.",
    rendimentoQtde: 900,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 15,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("manteiga") as string, quantidade: 50, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("farinhaDeTrigo") as string, quantidade: 50, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("leiteIntegral") as string, quantidade: 800, unidade: "ML", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("sal") as string, quantidade: 5, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
    ],
  })

  const strogonoffFrango = await salvarReceita(tenantId, userId, {
    nome: "Strogonoff de frango",
    descricao: "Frango em cubos ao molho cremoso de tomate e creme de leite.",
    modoPreparo:
      "Doure o frango com cebola e alho na manteiga. Junte o tomate picado e cozinhe até amaciar. Acrescente o creme de leite, ajuste o sal e finalize com batata palha.",
    rendimentoQtde: 1400,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 35,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("frango") as string, quantidade: 1000, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("cremeDeLeite") as string, quantidade: 300, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("tomate") as string, quantidade: 150, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("manteiga") as string, quantidade: 30, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("cebola") as string, quantidade: 100, unidade: "G", quantidadeEhBruta: true, ordem: 4 },
      { insumoId: insumos.get("alho") as string, quantidade: 10, unidade: "G", quantidadeEhBruta: true, ordem: 5 },
      { insumoId: insumos.get("sal") as string, quantidade: 8, unidade: "G", quantidadeEhBruta: true, ordem: 6 },
      { insumoId: insumos.get("batataPalha") as string, quantidade: 100, unidade: "G", quantidadeEhBruta: true, ordem: 7 },
    ],
  })

  const lasanha = await salvarReceita(tenantId, userId, {
    nome: "Lasanha à bolonhesa",
    descricao: "Lasanha de carne moída com molho branco e queijo mussarela.",
    modoPreparo:
      "Monte camadas de massa, carne moída refogada, molho branco e mussarela. Repita as camadas, finalize com queijo e asse a 180 °C até gratinar.",
    rendimentoQtde: 2750,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 70,
    validadeDias: 3,
    ativo: true,
    itens: [
      { insumoId: insumos.get("massaDeLasanha") as string, quantidade: 300, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { subReceitaId: carneMoidaRefogada, quantidade: 900, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { subReceitaId: molhoBranco, quantidade: 900, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("mussarela") as string, quantidade: 300, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
    ],
  })

  const salada = await salvarReceita(tenantId, userId, {
    nome: "Salada de alface, tomate e pepino",
    descricao: "Salada fresca com alface, tomate, pepino e cenoura, temperada com óleo e sal.",
    modoPreparo:
      "Lave e corte a alface, o tomate, o pepino e a cenoura. Misture tudo, tempere com óleo e sal e sirva gelada.",
    rendimentoQtde: 875,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 15,
    validadeDias: 2,
    ativo: true,
    itens: [
      { insumoId: insumos.get("alface") as string, quantidade: 300, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("tomate") as string, quantidade: 300, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("pepino") as string, quantidade: 200, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("cenoura") as string, quantidade: 150, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get("oleo") as string, quantidade: 20, unidade: "ML", quantidadeEhBruta: true, ordem: 4 },
      { insumoId: insumos.get("sal") as string, quantidade: 5, unidade: "G", quantidadeEhBruta: true, ordem: 5 },
    ],
  })

  const suco = await salvarReceita(tenantId, userId, {
    nome: "Suco de laranja",
    descricao: "Suco natural de laranja pera levemente adoçado.",
    modoPreparo:
      "Esprema as laranjas, coe o suco e misture o açúcar. Sirva gelado.",
    rendimentoQtde: 650,
    rendimentoUnidade: "ML",
    perdaPercent: 0,
    tempoPreparoMin: 10,
    validadeDias: 2,
    ativo: true,
    itens: [
      { insumoId: insumos.get("laranja") as string, quantidade: 1000, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("acucarRefinado") as string, quantidade: 30, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
    ],
  })

  const pudim = await salvarReceita(tenantId, userId, {
    nome: "Pudim de leite condensado",
    descricao: "Pudim cremoso de leite condensado com calda de caramelo.",
    modoPreparo:
      "Caramelize o açúcar na forma. Bata o leite condensado, o leite e os ovos no liquidificador, despeje na forma e asse em banho-maria a 160 °C até firmar. Gelar antes de desenformar.",
    rendimentoQtde: 1050,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    tempoPreparoMin: 80,
    validadeDias: 4,
    ativo: true,
    itens: [
      { insumoId: insumos.get("leiteCondensado") as string, quantidade: 395, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get("leiteIntegral") as string, quantidade: 400, unidade: "ML", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get("ovos") as string, quantidade: 200, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get("acucarRefinado") as string, quantidade: 100, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
    ],
  })

  return {
    massaDeBolo,
    brigadeiro,
    arroz,
    feijao,
    frangoDesfiado,
    carneMoidaRefogada,
    macarraoComCarneMoida,
    molhoBranco,
    strogonoffFrango,
    lasanha,
    salada,
    suco,
    pudim,
  }
}

async function semearProdutos(
  tenantId: string,
  userId: string,
  insumos: Map<string, string>,
  receitas: {
    massaDeBolo: string
    brigadeiro: string
    arroz: string
    feijao: string
    frangoDesfiado: string
    macarraoComCarneMoida: string
    strogonoffFrango: string
    lasanha: string
    salada: string
    suco: string
    pudim: string
  },
) {
  const categoriaDoces = await obterCategoria(tenantId, "PRODUTO", CATEGORIAS.produtos, 2)
  const categoriaRefeicoes = await obterCategoria(tenantId, "PRODUTO", CATEGORIAS.refeicoes, 1)
  const categoriaBebidas = await obterCategoria(tenantId, "PRODUTO", CATEGORIAS.bebidas, 3)
  const embalagem = (chave: string) => insumos.get(chave) as string
  const produtos: DadosProduto[] = [
    {
      nome: "Arroz, feijão e frango desfiado",
      descricao: "Prato com arroz branco, feijão carioca e frango desfiado. Porção de 400 g.",
      tipo: "MARMITA",
      categoriaId: categoriaRefeicoes.id,
      rotuloUnidadeVenda: "marmita",
      tempoPreparoMin: 10,
      validadeDias: 3,
      margemAlvoPercent: 45,
      precoVendaCentavos: 1990,
      ativo: true,
      pesoLiquidoG: 400,
      porcaoQuantidade: 400,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 marmita",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.arroz, quantidade: 200, unidade: "G", ordem: 0 },
        { receitaId: receitas.feijao, quantidade: 100, unidade: "G", ordem: 1 },
        { receitaId: receitas.frangoDesfiado, quantidade: 100, unidade: "G", ordem: 2 },
        { insumoId: embalagem("marmitaComTampa"), quantidade: 1, unidade: "UN", ordem: 3 },
        { insumoId: embalagem("sacolaKraft"), quantidade: 1, unidade: "UN", ordem: 4 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 5 },
      ],
    },
    {
      nome: "Macarrão com carne moída",
      descricao: "Macarrão espaguete ao molho de tomate com carne moída. Porção de 400 g.",
      tipo: "MARMITA",
      categoriaId: categoriaRefeicoes.id,
      rotuloUnidadeVenda: "marmita",
      tempoPreparoMin: 10,
      validadeDias: 3,
      margemAlvoPercent: 45,
      precoVendaCentavos: 2490,
      ativo: true,
      pesoLiquidoG: 400,
      porcaoQuantidade: 400,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 marmita",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.macarraoComCarneMoida, quantidade: 400, unidade: "G", ordem: 0 },
        { insumoId: embalagem("marmitaComTampa"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("sacolaKraft"), quantidade: 1, unidade: "UN", ordem: 2 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 3 },
      ],
    },
    {
      nome: "Strogonoff de frango com arroz",
      descricao: "Strogonoff de frango cremoso acompanhado de arroz branco. Porção de 400 g.",
      tipo: "MARMITA",
      categoriaId: categoriaRefeicoes.id,
      rotuloUnidadeVenda: "marmita",
      tempoPreparoMin: 10,
      validadeDias: 3,
      margemAlvoPercent: 45,
      precoVendaCentavos: 2190,
      ativo: true,
      pesoLiquidoG: 400,
      porcaoQuantidade: 400,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 marmita",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.strogonoffFrango, quantidade: 220, unidade: "G", ordem: 0 },
        { receitaId: receitas.arroz, quantidade: 180, unidade: "G", ordem: 1 },
        { insumoId: embalagem("marmitaComTampa"), quantidade: 1, unidade: "UN", ordem: 2 },
        { insumoId: embalagem("sacolaKraft"), quantidade: 1, unidade: "UN", ordem: 3 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 4 },
      ],
    },
    {
      nome: "Lasanha à bolonhesa",
      descricao: "Lasanha de carne moída com molho branco e mussarela. Porção de 400 g.",
      tipo: "MARMITA",
      categoriaId: categoriaRefeicoes.id,
      rotuloUnidadeVenda: "marmita",
      tempoPreparoMin: 10,
      validadeDias: 3,
      margemAlvoPercent: 45,
      precoVendaCentavos: 2790,
      ativo: true,
      pesoLiquidoG: 400,
      porcaoQuantidade: 400,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 marmita",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.lasanha, quantidade: 400, unidade: "G", ordem: 0 },
        { insumoId: embalagem("marmitaComTampa"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("sacolaKraft"), quantidade: 1, unidade: "UN", ordem: 2 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 3 },
      ],
    },
    {
      nome: "Salada de alface e tomate",
      descricao: "Salada fresca de alface, tomate, pepino e cenoura. Porção de 300 g.",
      tipo: "OUTRO",
      categoriaId: categoriaRefeicoes.id,
      rotuloUnidadeVenda: "porção",
      tempoPreparoMin: 5,
      validadeDias: 2,
      margemAlvoPercent: 45,
      precoVendaCentavos: 1290,
      ativo: true,
      pesoLiquidoG: 300,
      porcaoQuantidade: 300,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 porção",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.salada, quantidade: 300, unidade: "G", ordem: 0 },
        { insumoId: embalagem("marmitaComTampa"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("sacolaKraft"), quantidade: 1, unidade: "UN", ordem: 2 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 3 },
      ],
    },
    {
      nome: "Suco de laranja",
      descricao: "Suco natural de laranja pera, copo de 300 ml.",
      tipo: "BEBIDA",
      categoriaId: categoriaBebidas.id,
      rotuloUnidadeVenda: "copo",
      tempoPreparoMin: 5,
      validadeDias: 2,
      margemAlvoPercent: 45,
      precoVendaCentavos: 890,
      ativo: true,
      pesoLiquidoG: 300,
      porcaoQuantidade: 300,
      porcaoUnidade: "ML",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 copo 300 ml",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.suco, quantidade: 300, unidade: "ML", ordem: 0 },
        { insumoId: embalagem("copoComTampa"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 2 },
      ],
    },
    {
      nome: "Bolo caseiro",
      descricao: "Fatia de bolo amanteigado de baunilha. Porção de 100 g.",
      tipo: "OUTRO",
      categoriaId: categoriaDoces.id,
      rotuloUnidadeVenda: "fatia",
      tempoPreparoMin: 5,
      validadeDias: 5,
      margemAlvoPercent: 45,
      precoVendaCentavos: 800,
      ativo: true,
      pesoLiquidoG: 100,
      porcaoQuantidade: 100,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 fatia",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.massaDeBolo, quantidade: 100, unidade: "G", ordem: 0 },
        { insumoId: embalagem("caixaDeBolo"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 2 },
      ],
    },
    {
      nome: "Brigadeiro",
      descricao: "Brigadeiro tradicional de chocolate, unidade de 18 g.",
      tipo: "DOCE",
      categoriaId: categoriaDoces.id,
      rotuloUnidadeVenda: "unidade",
      tempoPreparoMin: 5,
      validadeDias: 7,
      margemAlvoPercent: 45,
      precoVendaCentavos: 350,
      ativo: true,
      pesoLiquidoG: 18,
      porcaoQuantidade: 18,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 unidade",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.brigadeiro, quantidade: 18, unidade: "G", ordem: 0 },
        { insumoId: embalagem("potinhoDeDoce"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 2 },
      ],
    },
    {
      nome: "Pudim de leite condensado",
      descricao: "Fatia de pudim cremoso de leite condensado com calda de caramelo. Porção de 120 g.",
      tipo: "DOCE",
      categoriaId: categoriaDoces.id,
      rotuloUnidadeVenda: "fatia",
      tempoPreparoMin: 5,
      validadeDias: 4,
      margemAlvoPercent: 45,
      precoVendaCentavos: 790,
      ativo: true,
      pesoLiquidoG: 120,
      porcaoQuantidade: 120,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: 1,
      medidaCaseira: "1 fatia",
      exibirNutricional: true,
      itens: [
        { receitaId: receitas.pudim, quantidade: 120, unidade: "G", ordem: 0 },
        { insumoId: embalagem("poteDeSobremesa"), quantidade: 1, unidade: "UN", ordem: 1 },
        { insumoId: embalagem("etiquetaAdesiva"), quantidade: 1, unidade: "UN", ordem: 2 },
      ],
    },
  ]
  const ids = new Map<string, string>()
  for (const produto of produtos) ids.set(produto.nome, await salvarProduto(tenantId, userId, produto))
  return ids
}

type ItemDeCompraDemo = { chave: string; quantidade: string; precoTotalCentavos: number }

const COMPRAS_EXTRAS: Array<{
  id: string
  data: ISODateString
  fornecedor: keyof ConfiguracaoSeedDemo["fornecedores"]
  observacoes: string
  itens: ItemDeCompraDemo[]
}> = [
  {
    id: "c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e6f",
    data: "2026-11-20",
    fornecedor: "hortifruti",
    observacoes: "Reposição de hortifruti do seed geral.",
    itens: [
      { chave: "cebola", quantidade: "2000", precoTotalCentavos: 1400 },
      { chave: "alho", quantidade: "200", precoTotalCentavos: 800 },
      { chave: "tomate", quantidade: "2000", precoTotalCentavos: 1500 },
      { chave: "cenoura", quantidade: "1000", precoTotalCentavos: 750 },
      { chave: "batata", quantidade: "2000", precoTotalCentavos: 1400 },
      { chave: "alface", quantidade: "500", precoTotalCentavos: 500 },
      { chave: "pepino", quantidade: "1000", precoTotalCentavos: 650 },
      { chave: "laranja", quantidade: "5000", precoTotalCentavos: 2500 },
    ],
  },
  {
    id: "d4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70",
    data: "2026-11-25",
    fornecedor: "carnes",
    observacoes: "Reposição de carnes do seed geral.",
    itens: [
      { chave: "frango", quantidade: "2000", precoTotalCentavos: 3800 },
      { chave: "carneMoida", quantidade: "2000", precoTotalCentavos: 8200 },
      { chave: "acem", quantidade: "1000", precoTotalCentavos: 4200 },
      { chave: "tilapia", quantidade: "1000", precoTotalCentavos: 3200 },
    ],
  },
  {
    id: "e5f6a7b8-c9d0-4e1f-a2b3-c4d5e6f70819",
    data: "2026-11-28",
    fornecedor: "embalagens",
    observacoes: "Reposição de embalagens do seed geral.",
    itens: [
      { chave: "marmitaComTampa", quantidade: "100", precoTotalCentavos: 11000 },
      { chave: "sacolaKraft", quantidade: "100", precoTotalCentavos: 7500 },
      { chave: "copoComTampa", quantidade: "100", precoTotalCentavos: 9500 },
      { chave: "poteDeSobremesa", quantidade: "100", precoTotalCentavos: 8500 },
      { chave: "etiquetaAdesiva", quantidade: "500", precoTotalCentavos: 4500 },
    ],
  },
]

async function semearComprasExtras(
  tenantId: string,
  userId: string,
  insumos: Map<string, string>,
  config: ConfiguracaoSeedDemo,
) {
  const porChave = new Map(INSUMOS.map((item) => [item.chave, item]))
  for (const compra of COMPRAS_EXTRAS) {
    const compraId = idDeCompraDoSeed(config, compra.id)
    const existente = await prisma.compra.findUnique({ where: { id: compraId }, select: { id: true } })
    if (existente) continue
    const fornecedor = await obterFornecedor(tenantId, config.fornecedores[compra.fornecedor], "Fornecedor criado pelo seed geral.")
    await registrarCompra(tenantId, userId, {
      id: compraId,
      data: compra.data,
      fornecedorId: fornecedor.id,
      observacoes: compra.observacoes,
      itens: compra.itens.map((item) => {
        const insumo = porChave.get(item.chave)
        if (!insumo) throw new Error(`Insumo ${item.chave} não existe no catálogo do seed.`)
        return {
          insumoId: insumos.get(item.chave) as string,
          unidadeBase: insumo.unidadeBase,
          quantidade: item.quantidade,
          precoTotalCentavos: item.precoTotalCentavos,
          atualizaCusto: false,
        }
      }),
    }, true)
  }
}

const DATA_DO_CONSENTIMENTO = new Date("2026-11-01T12:00:00.000Z")

const CLIENTES_DEMO = [
  {
    nome: "Mariana Souza",
    telefone: "+5511990000101",
    email: "mariana.souza@exemplo.com",
    origem: "WHATSAPP" as const,
    tags: ["VIP", "Almoço"],
    aceitaMarketing: true,
    observacoes: "Cliente criada pelo seed geral.",
    enderecos: [{ apelido: "Casa", logradouro: "Rua das Flores", numero: "120", bairro: "Jardim Paulista", cidade: "São Paulo", uf: "SP", cep: "01415-000", padrao: true }],
  },
  {
    nome: "Carlos Pereira",
    telefone: "+5511990000102",
    email: "carlos.pereira@exemplo.com",
    origem: "VITRINE" as const,
    tags: ["Entrega"],
    aceitaMarketing: false,
    observacoes: "Cliente criado pelo seed geral.",
    enderecos: [{ apelido: "Trabalho", logradouro: "Avenida Paulista", numero: "1000", complemento: "12º andar", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP", cep: "01310-100", padrao: true }],
  },
  {
    nome: "Fernanda Lima",
    telefone: "+5519990000103",
    email: "fernanda.lima@exemplo.com",
    origem: "INDICACAO" as const,
    tags: ["Retirada", "Sem lactose"],
    aceitaMarketing: true,
    observacoes: "Cliente criada pelo seed geral.",
    enderecos: [{ apelido: "Casa", logradouro: "Rua das Acácias", numero: "45", bairro: "Cambuí", cidade: "Campinas", uf: "SP", cep: "13025-000", padrao: true }],
  },
]

async function semearClientes(tenantId: string) {
  const ids = new Map<string, string>()
  for (const cliente of CLIENTES_DEMO) {
    const salvo = await prisma.cliente.upsert({
      where: { tenantId_telefone: { tenantId, telefone: cliente.telefone } },
      create: {
        tenantId,
        nome: cliente.nome,
        telefone: cliente.telefone,
        email: cliente.email,
        origem: cliente.origem,
        tags: cliente.tags,
        aceitaMarketing: cliente.aceitaMarketing,
        observacoes: cliente.observacoes,
        consentimentoLgpdEm: DATA_DO_CONSENTIMENTO,
      },
      update: {
        nome: cliente.nome,
        email: cliente.email,
        origem: cliente.origem,
        tags: cliente.tags,
        aceitaMarketing: cliente.aceitaMarketing,
        observacoes: cliente.observacoes,
        ativo: true,
      },
      select: { id: true },
    })
    await prisma.clienteEndereco.deleteMany({ where: { tenantId, clienteId: salvo.id } })
    await prisma.clienteEndereco.createMany({
      data: cliente.enderecos.map((endereco) => ({ tenantId, clienteId: salvo.id, ...endereco })),
    })
    ids.set(cliente.nome, salvo.id)
  }
  return ids
}

async function semearEstoqueDeProdutos(tenantId: string, produtos: Map<string, string>) {
  await prisma.$transaction(async (tx) => {
    const saldos = await tx.estoqueProduto.createManyAndReturn({
      data: [...produtos.values()].map((produtoId) => ({ tenantId, produtoId, qtdeAtual: 10, qtdeMinima: 2 })),
      skipDuplicates: true,
      select: { produtoId: true, qtdeAtual: true },
    })
    if (!saldos.length) return
    await tx.loteEstoque.createMany({
      data: saldos.map(({ produtoId, qtdeAtual }) => ({
        tenantId, produtoId, tipoItem: "PRODUTO", quantidade: qtdeAtual, codigo: `SEED-${produtoId}`,
      })),
    })
  })
}

async function semearPedidos(
  tenantId: string,
  userId: string,
  clientes: Map<string, string>,
  produtos: Map<string, string>,
  marcaDoSeed: string,
) {
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
  const hoje = hojeNoFuso(tenant.timezone)
  const ator = { userId, papel: "DONO" as const }
  const enderecoDeEntrega = {
    logradouro: "Avenida Paulista",
    numero: "1000",
    complemento: "12º andar",
    bairro: "Bela Vista",
    cidade: "São Paulo",
    uf: "SP",
    cep: "01310-100",
  }

  const criar = async (marcador: string, cliente: string, itens: Array<[string, number]>, tipoEntrega: "RETIRADA" | "ENTREGA", dias: number) => {
    const dados = esquemaCriarPedido.parse({
      clienteId: clientes.get(cliente) as string,
      itens: itens.map(([nome, quantidade]) => ({ produtoId: produtos.get(nome) as string, quantidade })),
      tipoEntrega,
      dataEntrega: somarDias(hoje, dias),
      taxaEntregaCentavos: tipoEntrega === "ENTREGA" ? 800 : 0,
      ...(tipoEntrega === "ENTREGA" ? { enderecoEntrega: enderecoDeEntrega } : {}),
      observacoes: `${marcaDoSeed} ${marcador}`,
      confirmarAoCriar: false,
    })
    const existente = await prisma.pedido.findFirst({ where: { tenantId, observacoes: dados.observacoes }, select: { id: true } })
    if (existente) return existente
    return criarPedido(tenantId, ator, dados)
  }

  const garantirStatus = async (pedidoId: string, alvo: StatusPedido) => {
    const pedido = await prisma.pedido.findFirst({ where: { tenantId, id: pedidoId }, select: { status: true, tipoEntrega: true } })
    if (!pedido || pedido.status === "CANCELADO") return
    const fluxo: StatusPedido[] = pedido.tipoEntrega === "ENTREGA"
      ? ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]
      : ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "ENTREGUE"]
    const atual = fluxo.indexOf(pedido.status)
    const destino = fluxo.indexOf(alvo)
    if (atual < 0 || destino < atual) return
    for (const proximo of fluxo.slice(atual + 1, destino + 1)) {
      await transicionarStatus(tenantId, ator, pedidoId, proximo)
    }
  }

  const registrarPagamentoSePreciso = async (pedidoId: string, quitar: boolean) => {
    const pedido = await prisma.pedido.findFirst({
      where: { tenantId, id: pedidoId },
      include: { pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } } },
    })
    if (!pedido || pedido.status === "CANCELADO") return
    const pago = pedido.pagamentos.reduce((soma, pagamento) => soma + pagamento.valorCentavos, 0)
    const valor = quitar ? pedido.totalCentavos - pago : pago === 0 ? Math.min(500, pedido.totalCentavos) : 0
    if (valor > 0) await registrarPagamento(tenantId, ator, pedidoId, { metodo: "PIX", valorCentavos: valor })
  }

  const pendente = await criar("pedido pendente", "Mariana Souza", [["Arroz, feijão e frango desfiado", 1]], "RETIRADA", 2)

  const confirmado = await criar("pedido confirmado com pagamento parcial", "Carlos Pereira", [["Macarrão com carne moída", 2]], "ENTREGA", 2)
  await garantirStatus(confirmado.id, "CONFIRMADO")
  await registrarPagamentoSePreciso(confirmado.id, false)

  const emProducao = await criar("pedido em produção", "Fernanda Lima", [["Strogonoff de frango com arroz", 1]], "RETIRADA", 1)
  await garantirStatus(emProducao.id, "EM_PRODUCAO")

  const pronto = await criar("pedido pronto", "Mariana Souza", [["Lasanha à bolonhesa", 1]], "RETIRADA", 1)
  await garantirStatus(pronto.id, "PRONTO")

  const emRota = await criar("pedido em rota de entrega", "Carlos Pereira", [["Salada de alface e tomate", 1], ["Suco de laranja", 2]], "ENTREGA", 0)
  await garantirStatus(emRota.id, "SAIU_PARA_ENTREGA")

  const entregue = await criar("pedido entregue e pago", "Fernanda Lima", [["Pudim de leite condensado", 2]], "RETIRADA", 0)
  await garantirStatus(entregue.id, "ENTREGUE")
  await registrarPagamentoSePreciso(entregue.id, true)

  const cancelado = await criar("pedido cancelado", "Mariana Souza", [["Bolo caseiro", 1]], "RETIRADA", 1)
  const estado = await prisma.pedido.findFirst({ where: { tenantId, id: cancelado.id }, select: { status: true } })
  if (estado && estado.status !== "CANCELADO") await cancelarPedido(tenantId, ator, cancelado.id, "Cancelamento do seed geral")

  return { pendente, confirmado, emProducao, pronto, emRota, entregue, cancelado }
}

/**
 * Catálogo genérico de insumos, estoque, receitas, produtos, compras, clientes e pedidos. Idempotente.
 * A configuração define a identidade do tenant; a Da Gabs reaproveita o mesmo catálogo com a sua.
 */
export async function semearCatalogoGeral(config: ConfiguracaoSeedDemo) {
  const { userId, tenantId } = await garantirTenantDemo(config)
  await ativarModulos(tenantId, ["NUTRICAO", "ESTOQUE"])

  const insumos = await semearInsumos(tenantId, config.fornecedorPrincipal)
  await semearEstoqueInicial(tenantId, userId, {
    compraId: idDeCompraDoSeed(config, ID_DA_COMPRA),
    data: DATA_DA_COMPRA,
    fornecedorNome: config.fornecedorPrincipal,
    fornecedorObservacoes: "Distribuidora criada pelo seed de insumos gerais.",
    observacoes: "Compra inicial do seed de insumos gerais.",
    itens: INSUMOS,
  })
  await semearComprasExtras(tenantId, userId, insumos, config)
  const receitas = await semearReceitas(tenantId, userId, insumos)
  const produtos = await semearProdutos(tenantId, userId, insumos, receitas)

  for (const receitaId of Object.values(receitas)) {
    await recalcularReceitaNutricional(tenantId, receitaId)
  }
  for (const produtoId of produtos.values()) {
    await recalcularProdutoNutricional(tenantId, produtoId)
  }

  await semearEstoqueDeProdutos(tenantId, produtos)
  const clientes = await semearClientes(tenantId)
  const pedidos = await semearPedidos(tenantId, userId, clientes, produtos, config.marcaDoSeed)

  return {
    tenantId,
    usuarioId: userId,
    insumos: insumos.size,
    receitas: Object.keys(receitas).length,
    produtos: produtos.size,
    clientes: clientes.size,
    pedidos: Object.keys(pedidos).length,
  }
}
