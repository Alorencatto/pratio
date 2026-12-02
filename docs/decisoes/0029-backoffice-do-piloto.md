# 0029 · Backoffice do piloto fechado (RF-010, #27)

O operador da plataforma cria um negócio ativo com assinatura em cortesia, usando o plano Pro existente como referência para limites já aplicados. O convite pessoal é de uso único, expira em sete dias e reutiliza o aceite por cadastro ou login. O negócio fica sem membro até o aceite. No ambiente do piloto, `CADASTRO_SOMENTE_CONVITE=true` bloqueia cadastro sem convite.

O backoffice permite atualizar o status do negócio e registrar Pix manual do piloto, com data, valor e referência. A referência é única por negócio. Os últimos 50 registros podem ser consultados no backoffice do negócio selecionado. O registro fica na auditoria e é independente dos pagamentos de pedidos e da cobrança recorrente.

A sessão de suporte é de leitura, dura 30 minutos e só está disponível a operadores da plataforma em negócios do piloto. Usa contexto de Gerente sem criar vínculo permanente. O cookie opaco é HTTP-only e o servidor valida a sessão do operador, o negócio, a validade e o encerramento. A auditoria guarda operador, motivo, início, expiração e encerramento explícito. O painel do negócio indica quando o suporte está ativo.
