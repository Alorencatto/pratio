-- CreateEnum
CREATE TYPE "TipoOperacao" AS ENUM ('MARMITA_FIT', 'MARMITA_TRADICIONAL', 'DOCERIA', 'OUTRO');

-- CreateEnum
CREATE TYPE "Modulo" AS ENUM ('NUTRICAO', 'ENTREGAS', 'ASSINATURAS', 'ESTOQUE', 'FINANCEIRO');

-- CreateEnum
CREATE TYPE "StatusTenant" AS ENUM ('TRIAL', 'ATIVO', 'SUSPENSO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "PapelMembro" AS ENUM ('DONO', 'GERENTE', 'COZINHA', 'ATENDENTE', 'ENTREGADOR');

-- CreateEnum
CREATE TYPE "UnidadeMedida" AS ENUM ('G', 'KG', 'ML', 'L', 'UN');

-- CreateEnum
CREATE TYPE "TipoInsumo" AS ENUM ('INGREDIENTE', 'EMBALAGEM', 'OUTRO');

-- CreateEnum
CREATE TYPE "BaseNutricional" AS ENUM ('CRU', 'COZIDO', 'PRONTO');

-- CreateEnum
CREATE TYPE "TipoProduto" AS ENUM ('MARMITA', 'DOCE', 'SALGADO', 'BEBIDA', 'KIT', 'OUTRO');

-- CreateEnum
CREATE TYPE "TipoCategoria" AS ENUM ('PRODUTO', 'INSUMO');

-- CreateEnum
CREATE TYPE "TipoCardapio" AS ENUM ('DIA', 'SEMANA', 'ENCOMENDA');

-- CreateEnum
CREATE TYPE "CanalPedido" AS ENUM ('MANUAL', 'VITRINE', 'WHATSAPP', 'ASSINATURA');

-- CreateEnum
CREATE TYPE "TipoEntrega" AS ENUM ('RETIRADA', 'ENTREGA');

-- CreateEnum
CREATE TYPE "StatusPedido" AS ENUM ('PENDENTE', 'CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'SAIU_PARA_ENTREGA', 'ENTREGUE', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusPagamentoPedido" AS ENUM ('PENDENTE', 'PARCIAL', 'PAGO', 'ESTORNADO');

-- CreateEnum
CREATE TYPE "MetodoPagamento" AS ENUM ('PIX', 'DINHEIRO', 'CARTAO', 'TRANSFERENCIA', 'OUTRO');

-- CreateEnum
CREATE TYPE "StatusPagamento" AS ENUM ('PENDENTE', 'CONFIRMADO', 'FALHOU', 'ESTORNADO');

-- CreateEnum
CREATE TYPE "StatusEntrega" AS ENUM ('AGUARDANDO', 'EM_ROTA', 'ENTREGUE', 'FALHOU');

-- CreateEnum
CREATE TYPE "FrequenciaAssinatura" AS ENUM ('SEMANAL', 'QUINZENAL', 'MENSAL');

-- CreateEnum
CREATE TYPE "StatusOrdemProducao" AS ENUM ('ABERTA', 'EM_ANDAMENTO', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "StatusListaCompras" AS ENUM ('RASCUNHO', 'EM_ANDAMENTO', 'CONCLUIDA');

-- CreateEnum
CREATE TYPE "TipoItemEstoque" AS ENUM ('INSUMO', 'PRODUTO');

-- CreateEnum
CREATE TYPE "TipoMovimentacao" AS ENUM ('ENTRADA', 'SAIDA', 'AJUSTE', 'PERDA', 'PRODUCAO');

-- CreateEnum
CREATE TYPE "TipoLancamento" AS ENUM ('RECEITA', 'DESPESA');

-- CreateEnum
CREATE TYPE "TipoCustoIndireto" AS ENUM ('FIXO', 'MAO_DE_OBRA', 'ENERGIA_GAS', 'OUTRO');

-- CreateEnum
CREATE TYPE "OrigemPreco" AS ENUM ('MANUAL', 'COMPRA', 'IMPORTACAO');

-- CreateEnum
CREATE TYPE "OrigemCliente" AS ENUM ('VITRINE', 'MANUAL', 'WHATSAPP', 'INDICACAO');

-- CreateEnum
CREATE TYPE "ArredondamentoPreco" AS ENUM ('NENHUM', 'PROXIMO_0_50', 'PROXIMO_1_00', 'TERMINA_90');

-- CreateEnum
CREATE TYPE "EventoNotificacao" AS ENUM ('PEDIDO_RECEBIDO', 'PEDIDO_CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'SAIU_PARA_ENTREGA', 'ENTREGUE', 'CANCELADO', 'LEMBRETE_PAGAMENTO');

-- CreateEnum
CREATE TYPE "CanalNotificacao" AS ENUM ('WHATSAPP', 'EMAIL');

-- CreateEnum
CREATE TYPE "StatusNotificacao" AS ENUM ('PENDENTE', 'ENVIADA', 'FALHOU');

-- CreateEnum
CREATE TYPE "TipoEventoPedido" AS ENUM ('STATUS', 'PAGAMENTO', 'NOTA', 'NOTIFICACAO', 'EDICAO');

-- CreateEnum
CREATE TYPE "StatusAssinaturaSaas" AS ENUM ('TRIAL', 'CORTESIA', 'ATIVA', 'INADIMPLENTE', 'CANCELADA');

-- CreateTable
CREATE TABLE "tenants" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "tipoOperacao" "TipoOperacao" NOT NULL DEFAULT 'OUTRO',
    "status" "StatusTenant" NOT NULL DEFAULT 'TRIAL',
    "trialAteEm" TIMESTAMP(3),
    "documento" TEXT,
    "email" TEXT,
    "telefone" TEXT,
    "whatsapp" TEXT,
    "chavePix" TEXT,
    "descricao" TEXT,
    "logoUrl" TEXT,
    "corPrimaria" TEXT DEFAULT '#16a34a',
    "timezone" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "endereco" JSONB,
    "aceitaRetirada" BOOLEAN NOT NULL DEFAULT true,
    "aceitaEntrega" BOOLEAN NOT NULL DEFAULT false,
    "taxaEntregaPadraoCentavos" INTEGER NOT NULL DEFAULT 0,
    "pedidoMinimoCentavos" INTEGER NOT NULL DEFAULT 0,
    "antecedenciaMinimaHoras" INTEGER NOT NULL DEFAULT 12,
    "horarioCorte" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_modulos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "modulo" "Modulo" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tenant_modulos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "config_financeira" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "margemPadraoPercent" DECIMAL(5,2) NOT NULL DEFAULT 40,
    "taxaPixPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "taxaCartaoPercent" DECIMAL(5,2) NOT NULL DEFAULT 3.5,
    "impostoPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "custoHoraMaoDeObraCentavos" INTEGER NOT NULL DEFAULT 0,
    "volumeMensalEstimado" INTEGER NOT NULL DEFAULT 100,
    "arredondamentoPreco" "ArredondamentoPreco" NOT NULL DEFAULT 'NENHUM',
    "limiteDescontoPercent" DECIMAL(5,2) NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "config_financeira_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ultimoLoginEm" TIMESTAMP(3),
    "superAdmin" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "papel" "PapelMembro" NOT NULL DEFAULT 'DONO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "convites" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "papel" "PapelMembro" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "aceitoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "convites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessoes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT,
    "refreshTokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ip" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planos_saas" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "precoMensalCentavos" INTEGER NOT NULL,
    "limitePedidosMes" INTEGER,
    "limiteProdutos" INTEGER,
    "limiteMembros" INTEGER,
    "modulosIncluidos" "Modulo"[],
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "planos_saas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assinaturas_saas" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "planoId" TEXT NOT NULL,
    "status" "StatusAssinaturaSaas" NOT NULL DEFAULT 'TRIAL',
    "gateway" TEXT,
    "gatewayClienteId" TEXT,
    "gatewayAssinaturaId" TEXT,
    "inicioEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "proximaCobrancaEm" TIMESTAMP(3),
    "canceladaEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assinaturas_saas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eventos_webhook" (
    "id" TEXT NOT NULL,
    "provedor" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "tipo" TEXT,
    "payload" JSONB NOT NULL,
    "processadoEm" TIMESTAMP(3),
    "erro" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eventos_webhook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alimentos_referencia" (
    "id" TEXT NOT NULL,
    "fonte" TEXT NOT NULL,
    "codigoFonte" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "baseNutricional" "BaseNutricional" NOT NULL DEFAULT 'CRU',
    "calorias" DECIMAL(10,3) NOT NULL,
    "proteinas" DECIMAL(10,3) NOT NULL,
    "carboidratos" DECIMAL(10,3) NOT NULL,
    "gorduras" DECIMAL(10,3) NOT NULL,
    "fibras" DECIMAL(10,3) NOT NULL,
    "sodioMg" DECIMAL(10,3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alimentos_referencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipo" "TipoCategoria" NOT NULL,
    "nome" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fornecedores" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "observacoes" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fornecedores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insumos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoInsumo" NOT NULL DEFAULT 'INGREDIENTE',
    "categoriaId" TEXT,
    "fornecedorPadraoId" TEXT,
    "alimentoReferenciaId" TEXT,
    "unidadeBase" "UnidadeMedida" NOT NULL,
    "embalagemQtde" DECIMAL(12,3) NOT NULL,
    "embalagemPrecoCentavos" INTEGER NOT NULL,
    "custoPorUnidadeBaseCentavos" DECIMAL(14,6) NOT NULL,
    "fatorCorrecao" DECIMAL(6,3) NOT NULL DEFAULT 1,
    "fatorCoccao" DECIMAL(6,3) NOT NULL DEFAULT 1,
    "baseNutricional" "BaseNutricional" NOT NULL DEFAULT 'CRU',
    "calorias" DECIMAL(10,3),
    "proteinas" DECIMAL(10,3),
    "carboidratos" DECIMAL(10,3),
    "gorduras" DECIMAL(10,3),
    "fibras" DECIMAL(10,3),
    "sodioMg" DECIMAL(10,3),
    "alergenicos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "imagemRotuloUrl" TEXT,
    "estoqueMinimo" DECIMAL(12,3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insumos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insumos_preco_historico" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "embalagemQtde" DECIMAL(12,3) NOT NULL,
    "embalagemPrecoCentavos" INTEGER NOT NULL,
    "custoPorUnidadeBaseCentavos" DECIMAL(14,6) NOT NULL,
    "origem" "OrigemPreco" NOT NULL DEFAULT 'MANUAL',
    "registradoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "insumos_preco_historico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receitas" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "modoPreparo" TEXT,
    "rendimentoQtde" DECIMAL(12,3) NOT NULL,
    "rendimentoUnidade" "UnidadeMedida" NOT NULL,
    "perdaPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "tempoPreparoMin" INTEGER,
    "validadeDias" INTEGER,
    "custoTotalCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "custoPorRendimentoCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "calculadoEm" TIMESTAMP(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "receitas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receita_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "receitaId" TEXT NOT NULL,
    "insumoId" TEXT,
    "subReceitaId" TEXT,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "unidade" "UnidadeMedida" NOT NULL,
    "quantidadeEhBruta" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "receita_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "tipo" "TipoProduto" NOT NULL DEFAULT 'OUTRO',
    "categoriaId" TEXT,
    "imagemUrl" TEXT,
    "rotuloUnidadeVenda" TEXT NOT NULL DEFAULT 'un',
    "precoVendaCentavos" INTEGER NOT NULL,
    "margemAlvoPercent" DECIMAL(5,2),
    "precoManual" BOOLEAN NOT NULL DEFAULT false,
    "tempoPreparoMin" INTEGER,
    "validadeDias" INTEGER,
    "capacidadeDiaria" INTEGER,
    "destaque" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "custoIngredientesCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "custoEmbalagemCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "custoMaoDeObraCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "custoIndiretoCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "custoTotalCentavos" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "precoSugeridoCentavos" INTEGER NOT NULL DEFAULT 0,
    "custoCalculadoEm" TIMESTAMP(3),
    "exibirNutricional" BOOLEAN NOT NULL DEFAULT false,
    "pesoLiquidoG" DECIMAL(12,3),
    "calorias" DECIMAL(10,3),
    "proteinas" DECIMAL(10,3),
    "carboidratos" DECIMAL(10,3),
    "gorduras" DECIMAL(10,3),
    "fibras" DECIMAL(10,3),
    "sodioMg" DECIMAL(10,3),
    "ingredientesTexto" TEXT,
    "alergenicos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produto_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "insumoId" TEXT,
    "receitaId" TEXT,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "unidade" "UnidadeMedida" NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "produto_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custos_indiretos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoCustoIndireto" NOT NULL DEFAULT 'FIXO',
    "valorMensalCentavos" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "custos_indiretos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cardapios" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "tipo" "TipoCardapio" NOT NULL DEFAULT 'SEMANA',
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE NOT NULL,
    "publicado" BOOLEAN NOT NULL DEFAULT false,
    "publicadoEm" TIMESTAMP(3),
    "corteEm" TIMESTAMP(3),
    "mensagemTopo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cardapios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cardapio_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "cardapioId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "data" DATE,
    "precoCentavos" INTEGER,
    "limiteQuantidade" INTEGER,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "cardapio_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "email" TEXT,
    "documento" TEXT,
    "observacoes" TEXT,
    "origem" "OrigemCliente" NOT NULL DEFAULT 'MANUAL',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "consentimentoLgpdEm" TIMESTAMP(3),
    "aceitaMarketing" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cliente_enderecos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "apelido" TEXT,
    "cep" TEXT,
    "logradouro" TEXT NOT NULL,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "uf" TEXT NOT NULL,
    "referencia" TEXT,
    "padrao" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "cliente_enderecos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cliente_perfis_nutricionais" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "objetivo" TEXT,
    "pesoKg" DECIMAL(6,2),
    "alturaCm" INTEGER,
    "metaCalorias" INTEGER,
    "metaProteinaG" INTEGER,
    "metaCarboidratoG" INTEGER,
    "metaGorduraG" INTEGER,
    "restricoes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferencias" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "observacoes" TEXT,
    "consentimentoSensivelEm" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cliente_perfis_nutricionais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "clienteId" TEXT NOT NULL,
    "cardapioId" TEXT,
    "assinaturaId" TEXT,
    "canal" "CanalPedido" NOT NULL DEFAULT 'MANUAL',
    "tipoEntrega" "TipoEntrega" NOT NULL DEFAULT 'RETIRADA',
    "status" "StatusPedido" NOT NULL DEFAULT 'PENDENTE',
    "statusPagamento" "StatusPagamentoPedido" NOT NULL DEFAULT 'PENDENTE',
    "dataEntrega" DATE NOT NULL,
    "janelaInicio" TEXT,
    "janelaFim" TEXT,
    "enderecoEntrega" JSONB,
    "zonaEntregaId" TEXT,
    "subtotalCentavos" INTEGER NOT NULL,
    "descontoCentavos" INTEGER NOT NULL DEFAULT 0,
    "descontoMotivo" TEXT,
    "taxaEntregaCentavos" INTEGER NOT NULL DEFAULT 0,
    "totalCentavos" INTEGER NOT NULL,
    "custoTotalCentavos" INTEGER NOT NULL DEFAULT 0,
    "observacoes" TEXT,
    "canceladoMotivo" TEXT,
    "canceladoEm" TIMESTAMP(3),
    "criadoPorId" TEXT,
    "publicToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "nomeSnapshot" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "precoUnitarioCentavos" INTEGER NOT NULL,
    "custoUnitarioCentavos" INTEGER NOT NULL DEFAULT 0,
    "totalCentavos" INTEGER NOT NULL,
    "observacao" TEXT,

    CONSTRAINT "pedido_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_eventos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "tipo" "TipoEventoPedido" NOT NULL,
    "statusAnterior" "StatusPedido",
    "statusNovo" "StatusPedido",
    "descricao" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedido_eventos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagamentos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "metodo" "MetodoPagamento" NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "status" "StatusPagamento" NOT NULL DEFAULT 'PENDENTE',
    "gatewayId" TEXT,
    "pixCopiaCola" TEXT,
    "pixExpiraEm" TIMESTAMP(3),
    "pagoEm" TIMESTAMP(3),
    "registradoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contadores_sequenciais" (
    "tenantId" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contadores_sequenciais_pkey" PRIMARY KEY ("tenantId","chave")
);

-- CreateTable
CREATE TABLE "zonas_entrega" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "bairros" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "taxaCentavos" INTEGER NOT NULL,
    "pedidoMinimoCentavos" INTEGER,
    "prazoMinutos" INTEGER,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "zonas_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entregas" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "entregadorMembershipId" TEXT,
    "status" "StatusEntrega" NOT NULL DEFAULT 'AGUARDANDO',
    "ordemRota" INTEGER,
    "saiuEm" TIMESTAMP(3),
    "entregueEm" TIMESTAMP(3),
    "observacao" TEXT,

    CONSTRAINT "entregas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assinaturas_cliente" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "frequencia" "FrequenciaAssinatura" NOT NULL DEFAULT 'SEMANAL',
    "diasSemana" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "tipoEntrega" "TipoEntrega" NOT NULL DEFAULT 'RETIRADA',
    "enderecoId" TEXT,
    "janelaInicio" TEXT,
    "janelaFim" TEXT,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "inicioEm" DATE NOT NULL,
    "fimEm" DATE,
    "proximaGeracaoEm" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assinaturas_cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assinatura_cliente_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "assinaturaId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,

    CONSTRAINT "assinatura_cliente_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordens_producao" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "status" "StatusOrdemProducao" NOT NULL DEFAULT 'ABERTA',
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ordens_producao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ordem_producao_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ordemProducaoId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "qtdePlanejada" INTEGER NOT NULL,
    "qtdeProduzida" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ordem_producao_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listas_compras" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ordemProducaoId" TEXT,
    "titulo" TEXT NOT NULL,
    "periodoDe" DATE NOT NULL,
    "periodoAte" DATE NOT NULL,
    "status" "StatusListaCompras" NOT NULL DEFAULT 'RASCUNHO',
    "custoEstimadoCentavos" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listas_compras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lista_compras_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "listaId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "unidade" "UnidadeMedida" NOT NULL,
    "qtdeNecessaria" DECIMAL(12,3) NOT NULL,
    "qtdeEmEstoque" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "qtdeComprar" DECIMAL(12,3) NOT NULL,
    "embalagensComprar" INTEGER NOT NULL DEFAULT 0,
    "custoEstimadoCentavos" INTEGER NOT NULL DEFAULT 0,
    "comprado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "lista_compras_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estoque_insumos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "qtdeAtual" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "qtdeMinima" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estoque_insumos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estoque_produtos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "qtdeAtual" INTEGER NOT NULL DEFAULT 0,
    "qtdeMinima" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estoque_produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimentacoes_estoque" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipoItem" "TipoItemEstoque" NOT NULL,
    "insumoId" TEXT,
    "produtoId" TEXT,
    "tipo" "TipoMovimentacao" NOT NULL,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "saldoAnterior" DECIMAL(12,3) NOT NULL,
    "saldoAtual" DECIMAL(12,3) NOT NULL,
    "motivo" TEXT,
    "pedidoId" TEXT,
    "compraId" TEXT,
    "ordemProducaoId" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimentacoes_estoque_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compras" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "fornecedorId" TEXT,
    "listaComprasId" TEXT,
    "data" DATE NOT NULL,
    "totalCentavos" INTEGER NOT NULL,
    "comprovanteUrl" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compra_itens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "compraId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "precoTotalCentavos" INTEGER NOT NULL,
    "atualizaCusto" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "compra_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lancamentos_financeiros" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipo" "TipoLancamento" NOT NULL,
    "categoria" TEXT NOT NULL,
    "descricao" TEXT,
    "valorCentavos" INTEGER NOT NULL,
    "data" DATE NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT true,
    "pedidoId" TEXT,
    "compraId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lancamentos_financeiros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modelos_mensagem" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "evento" "EventoNotificacao" NOT NULL,
    "canal" "CanalNotificacao" NOT NULL DEFAULT 'WHATSAPP',
    "texto" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "modelos_mensagem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificacoes_log" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pedidoId" TEXT,
    "clienteId" TEXT,
    "evento" "EventoNotificacao" NOT NULL,
    "canal" "CanalNotificacao" NOT NULL,
    "destino" TEXT NOT NULL,
    "status" "StatusNotificacao" NOT NULL DEFAULT 'PENDENTE',
    "erro" TEXT,
    "enviadaEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificacoes_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "antes" JSONB,
    "depois" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenants_slug_key" ON "tenants"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_modulos_tenantId_modulo_key" ON "tenant_modulos"("tenantId", "modulo");

-- CreateIndex
CREATE UNIQUE INDEX "config_financeira_tenantId_key" ON "config_financeira"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "memberships_tenantId_idx" ON "memberships"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_userId_tenantId_key" ON "memberships"("userId", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "convites_tokenHash_key" ON "convites"("tokenHash");

-- CreateIndex
CREATE INDEX "convites_tenantId_email_idx" ON "convites"("tenantId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "sessoes_refreshTokenHash_key" ON "sessoes"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "sessoes_userId_idx" ON "sessoes"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "planos_saas_codigo_key" ON "planos_saas"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "assinaturas_saas_tenantId_key" ON "assinaturas_saas"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "eventos_webhook_provedor_eventoId_key" ON "eventos_webhook"("provedor", "eventoId");

-- CreateIndex
CREATE INDEX "alimentos_referencia_nome_idx" ON "alimentos_referencia"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "alimentos_referencia_fonte_codigoFonte_key" ON "alimentos_referencia"("fonte", "codigoFonte");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_tenantId_tipo_nome_key" ON "categorias"("tenantId", "tipo", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "fornecedores_tenantId_nome_key" ON "fornecedores"("tenantId", "nome");

-- CreateIndex
CREATE INDEX "insumos_tenantId_ativo_idx" ON "insumos"("tenantId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "insumos_tenantId_nome_key" ON "insumos"("tenantId", "nome");

-- CreateIndex
CREATE INDEX "insumos_preco_historico_tenantId_insumoId_registradoEm_idx" ON "insumos_preco_historico"("tenantId", "insumoId", "registradoEm");

-- CreateIndex
CREATE INDEX "receitas_tenantId_ativo_idx" ON "receitas"("tenantId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "receitas_tenantId_nome_key" ON "receitas"("tenantId", "nome");

-- CreateIndex
CREATE INDEX "receita_itens_tenantId_receitaId_idx" ON "receita_itens"("tenantId", "receitaId");

-- CreateIndex
CREATE INDEX "produtos_tenantId_ativo_idx" ON "produtos"("tenantId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "produtos_tenantId_nome_key" ON "produtos"("tenantId", "nome");

-- CreateIndex
CREATE INDEX "produto_itens_tenantId_produtoId_idx" ON "produto_itens"("tenantId", "produtoId");

-- CreateIndex
CREATE INDEX "custos_indiretos_tenantId_ativo_idx" ON "custos_indiretos"("tenantId", "ativo");

-- CreateIndex
CREATE INDEX "cardapios_tenantId_publicado_dataInicio_idx" ON "cardapios"("tenantId", "publicado", "dataInicio");

-- CreateIndex
CREATE INDEX "cardapio_itens_tenantId_cardapioId_idx" ON "cardapio_itens"("tenantId", "cardapioId");

-- CreateIndex
CREATE UNIQUE INDEX "cardapio_itens_cardapioId_produtoId_data_key" ON "cardapio_itens"("cardapioId", "produtoId", "data");

-- CreateIndex
CREATE INDEX "clientes_tenantId_nome_idx" ON "clientes"("tenantId", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_tenantId_telefone_key" ON "clientes"("tenantId", "telefone");

-- CreateIndex
CREATE INDEX "cliente_enderecos_tenantId_clienteId_idx" ON "cliente_enderecos"("tenantId", "clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "cliente_perfis_nutricionais_clienteId_key" ON "cliente_perfis_nutricionais"("clienteId");

-- CreateIndex
CREATE INDEX "cliente_perfis_nutricionais_tenantId_idx" ON "cliente_perfis_nutricionais"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_publicToken_key" ON "pedidos"("publicToken");

-- CreateIndex
CREATE INDEX "pedidos_tenantId_dataEntrega_status_idx" ON "pedidos"("tenantId", "dataEntrega", "status");

-- CreateIndex
CREATE INDEX "pedidos_tenantId_clienteId_idx" ON "pedidos"("tenantId", "clienteId");

-- CreateIndex
CREATE INDEX "pedidos_tenantId_statusPagamento_idx" ON "pedidos"("tenantId", "statusPagamento");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_tenantId_numero_key" ON "pedidos"("tenantId", "numero");

-- CreateIndex
CREATE INDEX "pedido_itens_tenantId_pedidoId_idx" ON "pedido_itens"("tenantId", "pedidoId");

-- CreateIndex
CREATE INDEX "pedido_itens_tenantId_produtoId_idx" ON "pedido_itens"("tenantId", "produtoId");

-- CreateIndex
CREATE INDEX "pedido_eventos_tenantId_pedidoId_createdAt_idx" ON "pedido_eventos"("tenantId", "pedidoId", "createdAt");

-- CreateIndex
CREATE INDEX "pagamentos_tenantId_pedidoId_idx" ON "pagamentos"("tenantId", "pedidoId");

-- CreateIndex
CREATE INDEX "pagamentos_gatewayId_idx" ON "pagamentos"("gatewayId");

-- CreateIndex
CREATE INDEX "zonas_entrega_tenantId_ativo_idx" ON "zonas_entrega"("tenantId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "entregas_pedidoId_key" ON "entregas"("pedidoId");

-- CreateIndex
CREATE INDEX "entregas_tenantId_status_idx" ON "entregas"("tenantId", "status");

-- CreateIndex
CREATE INDEX "assinaturas_cliente_tenantId_ativa_proximaGeracaoEm_idx" ON "assinaturas_cliente"("tenantId", "ativa", "proximaGeracaoEm");

-- CreateIndex
CREATE UNIQUE INDEX "ordens_producao_tenantId_data_key" ON "ordens_producao"("tenantId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "ordem_producao_itens_ordemProducaoId_produtoId_key" ON "ordem_producao_itens"("ordemProducaoId", "produtoId");

-- CreateIndex
CREATE INDEX "listas_compras_tenantId_periodoDe_idx" ON "listas_compras"("tenantId", "periodoDe");

-- CreateIndex
CREATE UNIQUE INDEX "lista_compras_itens_listaId_insumoId_key" ON "lista_compras_itens"("listaId", "insumoId");

-- CreateIndex
CREATE UNIQUE INDEX "estoque_insumos_insumoId_key" ON "estoque_insumos"("insumoId");

-- CreateIndex
CREATE INDEX "estoque_insumos_tenantId_idx" ON "estoque_insumos"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "estoque_produtos_produtoId_key" ON "estoque_produtos"("produtoId");

-- CreateIndex
CREATE INDEX "estoque_produtos_tenantId_idx" ON "estoque_produtos"("tenantId");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_tenantId_createdAt_idx" ON "movimentacoes_estoque"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_tenantId_insumoId_idx" ON "movimentacoes_estoque"("tenantId", "insumoId");

-- CreateIndex
CREATE INDEX "movimentacoes_estoque_tenantId_produtoId_idx" ON "movimentacoes_estoque"("tenantId", "produtoId");

-- CreateIndex
CREATE INDEX "compras_tenantId_data_idx" ON "compras"("tenantId", "data");

-- CreateIndex
CREATE INDEX "lancamentos_financeiros_tenantId_data_idx" ON "lancamentos_financeiros"("tenantId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "modelos_mensagem_tenantId_evento_canal_key" ON "modelos_mensagem"("tenantId", "evento", "canal");

-- CreateIndex
CREATE INDEX "notificacoes_log_tenantId_pedidoId_idx" ON "notificacoes_log"("tenantId", "pedidoId");

-- CreateIndex
CREATE INDEX "notificacoes_log_status_idx" ON "notificacoes_log"("status");

-- CreateIndex
CREATE INDEX "audit_logs_tenantId_entidade_entidadeId_idx" ON "audit_logs"("tenantId", "entidade", "entidadeId");

-- CreateIndex
CREATE INDEX "audit_logs_tenantId_createdAt_idx" ON "audit_logs"("tenantId", "createdAt");

-- AddForeignKey
ALTER TABLE "tenant_modulos" ADD CONSTRAINT "tenant_modulos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "config_financeira" ADD CONSTRAINT "config_financeira_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "convites" ADD CONSTRAINT "convites_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinaturas_saas" ADD CONSTRAINT "assinaturas_saas_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinaturas_saas" ADD CONSTRAINT "assinaturas_saas_planoId_fkey" FOREIGN KEY ("planoId") REFERENCES "planos_saas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categorias" ADD CONSTRAINT "categorias_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fornecedores" ADD CONSTRAINT "fornecedores_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos" ADD CONSTRAINT "insumos_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "categorias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos" ADD CONSTRAINT "insumos_fornecedorPadraoId_fkey" FOREIGN KEY ("fornecedorPadraoId") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos" ADD CONSTRAINT "insumos_alimentoReferenciaId_fkey" FOREIGN KEY ("alimentoReferenciaId") REFERENCES "alimentos_referencia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos" ADD CONSTRAINT "insumos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos_preco_historico" ADD CONSTRAINT "insumos_preco_historico_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos_preco_historico" ADD CONSTRAINT "insumos_preco_historico_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receitas" ADD CONSTRAINT "receitas_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_itens" ADD CONSTRAINT "receita_itens_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_itens" ADD CONSTRAINT "receita_itens_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_itens" ADD CONSTRAINT "receita_itens_subReceitaId_fkey" FOREIGN KEY ("subReceitaId") REFERENCES "receitas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_itens" ADD CONSTRAINT "receita_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produtos" ADD CONSTRAINT "produtos_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "categorias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produtos" ADD CONSTRAINT "produtos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produto_itens" ADD CONSTRAINT "produto_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produto_itens" ADD CONSTRAINT "produto_itens_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produto_itens" ADD CONSTRAINT "produto_itens_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produto_itens" ADD CONSTRAINT "produto_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custos_indiretos" ADD CONSTRAINT "custos_indiretos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cardapios" ADD CONSTRAINT "cardapios_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cardapio_itens" ADD CONSTRAINT "cardapio_itens_cardapioId_fkey" FOREIGN KEY ("cardapioId") REFERENCES "cardapios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cardapio_itens" ADD CONSTRAINT "cardapio_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cardapio_itens" ADD CONSTRAINT "cardapio_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cliente_enderecos" ADD CONSTRAINT "cliente_enderecos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cliente_enderecos" ADD CONSTRAINT "cliente_enderecos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cliente_perfis_nutricionais" ADD CONSTRAINT "cliente_perfis_nutricionais_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cliente_perfis_nutricionais" ADD CONSTRAINT "cliente_perfis_nutricionais_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_cardapioId_fkey" FOREIGN KEY ("cardapioId") REFERENCES "cardapios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_assinaturaId_fkey" FOREIGN KEY ("assinaturaId") REFERENCES "assinaturas_cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_zonaEntregaId_fkey" FOREIGN KEY ("zonaEntregaId") REFERENCES "zonas_entrega"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_eventos" ADD CONSTRAINT "pedido_eventos_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_eventos" ADD CONSTRAINT "pedido_eventos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contadores_sequenciais" ADD CONSTRAINT "contadores_sequenciais_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "zonas_entrega" ADD CONSTRAINT "zonas_entrega_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entregas" ADD CONSTRAINT "entregas_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entregas" ADD CONSTRAINT "entregas_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinaturas_cliente" ADD CONSTRAINT "assinaturas_cliente_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinaturas_cliente" ADD CONSTRAINT "assinaturas_cliente_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinatura_cliente_itens" ADD CONSTRAINT "assinatura_cliente_itens_assinaturaId_fkey" FOREIGN KEY ("assinaturaId") REFERENCES "assinaturas_cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinatura_cliente_itens" ADD CONSTRAINT "assinatura_cliente_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assinatura_cliente_itens" ADD CONSTRAINT "assinatura_cliente_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordens_producao" ADD CONSTRAINT "ordens_producao_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordem_producao_itens" ADD CONSTRAINT "ordem_producao_itens_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "ordens_producao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordem_producao_itens" ADD CONSTRAINT "ordem_producao_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ordem_producao_itens" ADD CONSTRAINT "ordem_producao_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listas_compras" ADD CONSTRAINT "listas_compras_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "ordens_producao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listas_compras" ADD CONSTRAINT "listas_compras_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compras_itens" ADD CONSTRAINT "lista_compras_itens_listaId_fkey" FOREIGN KEY ("listaId") REFERENCES "listas_compras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compras_itens" ADD CONSTRAINT "lista_compras_itens_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compras_itens" ADD CONSTRAINT "lista_compras_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estoque_insumos" ADD CONSTRAINT "estoque_insumos_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estoque_insumos" ADD CONSTRAINT "estoque_insumos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estoque_produtos" ADD CONSTRAINT "estoque_produtos_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estoque_produtos" ADD CONSTRAINT "estoque_produtos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_estoque" ADD CONSTRAINT "movimentacoes_estoque_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compras" ADD CONSTRAINT "compras_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "fornecedores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compras" ADD CONSTRAINT "compras_listaComprasId_fkey" FOREIGN KEY ("listaComprasId") REFERENCES "listas_compras"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compras" ADD CONSTRAINT "compras_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compra_itens" ADD CONSTRAINT "compra_itens_compraId_fkey" FOREIGN KEY ("compraId") REFERENCES "compras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compra_itens" ADD CONSTRAINT "compra_itens_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compra_itens" ADD CONSTRAINT "compra_itens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamentos_financeiros" ADD CONSTRAINT "lancamentos_financeiros_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modelos_mensagem" ADD CONSTRAINT "modelos_mensagem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes_log" ADD CONSTRAINT "notificacoes_log_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- CHECKs adicionais (seção 9.4 de docs/produto-saas.md)
-- Restrições que o Prisma não expressa.
-- ============================================================

-- Exatamente uma origem por item
ALTER TABLE receita_itens ADD CONSTRAINT receita_itens_origem_chk
  CHECK (("insumoId" IS NOT NULL)::int + ("subReceitaId" IS NOT NULL)::int = 1);

ALTER TABLE produto_itens ADD CONSTRAINT produto_itens_origem_chk
  CHECK (("insumoId" IS NOT NULL)::int + ("receitaId" IS NOT NULL)::int = 1);

ALTER TABLE movimentacoes_estoque ADD CONSTRAINT mov_estoque_item_chk
  CHECK (("insumoId" IS NOT NULL)::int + ("produtoId" IS NOT NULL)::int = 1);

-- Fator de correção nunca abaixo de 1
ALTER TABLE insumos ADD CONSTRAINT insumos_fc_chk CHECK ("fatorCorrecao" >= 1);

-- Receita não pode referenciar a si mesma (ciclos maiores validados no serviço)
ALTER TABLE receita_itens ADD CONSTRAINT receita_itens_self_chk
  CHECK ("subReceitaId" IS NULL OR "subReceitaId" <> "receitaId");
