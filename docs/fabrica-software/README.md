Comece pela [arquitetura](ARQUITETURA.md), pelo [guia de ativação](hermes-grokbot.md) e pela [integração com o Orca](ORCA.md).

# Escolha do executor

A conta do proprietário é a única autorizada a aprovar. Não dê aos agentes credenciais do proprietário. Use uma conta de desenvolvimento separada e limitada ao repositório, sem produção. O worktree isola alterações de código, não credenciais.

Na issue do GitHub, no campo de novo comentário, copie apenas uma das linhas sugeridas no plano. A barra é uma convenção do workflow. Não digite no terminal para iniciar a demanda. Substitua o código de exemplo pelo exibido pelo bot.

- `/aprovar 0123456789abcdef cloud` chama a API do Cursor, dependendo da chave e da variável de ativação.
- `/aprovar 0123456789abcdef orca-claude` reserva a issue e aciona o webhook do Orca com Claude Code.
- `/aprovar 0123456789abcdef orca-codex` reserva a issue e aciona o webhook do Orca com Codex.
- `/aprovar 0123456789abcdef cursor-local` permanece compatível. Não há executor nativo para essa opção. A issue informa isso. O script `.ai/mac.py` é legado.

## Configurar o Orca

Siga [ORCA.md](ORCA.md): bot Pratio Developer, automação por webhook, secrets `PRATIO_ORCA_WEBHOOK_URL` e `PRATIO_ORCA_WEBHOOK_SECRET`, e a variável `PRATIO_ORCA_ENABLED`. Depois da aprovação, o GitHub Actions valida autoria, hash, versão, status, execução duplicada e PR aberto. Em seguida reserva a demanda e envia o POST. O aceite HTTP não inicia o desenvolvimento. O bot do Orca marca `ai:running` quando começar.

Não execute `python3 -B .ai/mac.py --executar`. Esse monitoramento periódico foi descontinuado para as rotas Orca. A opção cloud continua independente. As rotas Orca funcionam mesmo com `PRATIO_CURSOR_ENABLED=false`. Não existe troca automática para cloud.

A label `ai:local` indica reserva para o executor local. Uma sessão iniciada não comprova entrega. Confira o agente e o PR no GitHub. Se ocorrer falha, cheque webhook, worktree, branch ou PR antes de recuperar. Não retire reservas de execuções ativas.

## Legado: `.ai/mac.py`

O arquivo permanece só por compatibilidade com `cursor-local` e com reservas antigas. Não é necessário para o Orca. Se ainda precisar do CLI local em ambiente isolado, use uma cópia confiável da main e autenticação própria. Não deixe um laço de consulta a cada 60 segundos como caminho oficial.

# Pratio • Operação das fases 1 e 2

## Antes de ativar

O instalador externo publica um PR, cria as labels ausentes, vincula o Project pessoal Pratio — Fábrica e adiciona até 500 issues abertas. O Project deve permanecer privado. Caso a configuração pare, execute `bash .ai/configurar.sh` no clone indicado pelo instalador. Não repita o push. Não há mudanças de schema ou de produto.

1. Revise o PR, o acesso do GitHub Actions e a proteção de main. Exija PR e CI. Proteja workflows e .ai contra alterações não revisadas. Se o PR for criado na sua própria identidade, valide quem poderá aprová-lo. Garanta que preview da Vercel use Postgres separado, inclusive para prisma migrate deploy. Não disponibilize segredos de produção ao agente.
2. Após merge, no Project habilite Workflows → Auto-add para Alorencatto/pratio com filtro is:issue is:open. Crie três vistas por label pilar:comercial, pilar:projetos e pilar:suporte. Agrupe por Etapa. Os campos personalizados são manuais nestas fases. Issues antigas exigem uma label de pilar para entrar no fluxo.
3. Teste com uma issue fictícia de documentação e sem chave. A aprovação cloud deve registrar simulação. A aprovação Orca, sem webhook, deve informar a configuração faltante. Verifique o histórico de Actions. Testes offline: `python3 -B .ai/test_fabrica.py`, `python3 -B .ai/test_orca.py` e `python3 -B .ai/test_mac.py`.
4. Conecte o Cursor Cloud ao repositório e configure ambiente Node 24 e pnpm. Confirme limites de cobrança e acesso à API. Não habilite um segundo gatilho por label ou comentário no Cursor. GitHub Actions chama diretamente POST https://api.cursor.com/v1/agents. Documentação em https://cursor.com/docs/cloud-agent/api/endpoints.
5. No terminal autenticado, guarde a chave pelo prompt oculto. Depois habilite a execução. Nunca publique chaves em issues.

```bash
gh secret set CURSOR_API_KEY -R Alorencatto/pratio
gh variable set PRATIO_CURSOR_ENABLED --body true -R Alorencatto/pratio
gh secret set PRATIO_ORCA_WEBHOOK_URL -R Alorencatto/pratio
gh secret set PRATIO_ORCA_WEBHOOK_SECRET -R Alorencatto/pratio
gh variable set PRATIO_ORCA_ENABLED --body true -R Alorencatto/pratio
```

O secret de assinatura do Orca é opcional e, quando usado, deve ser Standard Webhooks. Detalhes em [ORCA.md](ORCA.md).

## Uso

**Comercial.** Use o formulário para registrar prospecção, diagnóstico, proposta e próximo follow-up. Atualize as labels comercial:* e a data no registro. Nenhum contato com clientes é enviado. Após aceite, escreva um comentário com /projeto na primeira linha e o escopo sanitizado nas linhas seguintes.

**Suporte.** Registre impacto, reprodução, horário, trace ID e análise. Nunca copie payloads reais, tokens, contatos ou dados de usuários. Um adaptador de monitoramento pode criar uma issue com pilar:suporte, título com identificador único, evidência sanitizada e hipótese. Deduplicar pelo identificador na origem. O adaptador não recebe permissão para aprovar. Após análise, converta com o mesmo comando.

```
/projeto
Correção de pedido em duplicidade. Reproduzir em teste isolado.
Aceite: repetir a solicitação não cria um segundo pedido.
```

A conversão cria uma issue vinculada, envia somente o resumo informado e gera o plano. Uma conversão por origem. Se a criação falhar, verifique se a filha existe antes de retirar fluxo:convertido. Se a filha estiver sem plano, use /planejar nela.

**Projetos.** Preencha o formulário ou rotule uma issue existente. No modo manual o rascunho automático é baseado em regras e no texto da demanda. Não faz uma análise semântica do código. Peça ao planejador a análise complementar usando o prompt abaixo ou revise diretamente. Converse nos comentários. Comentários comuns não alteram o escopo. Para substituir, publique o plano INTEGRAL em um comentário novo.

```
/plano
Objetivo e RF ...
Escopo e exclusões ...
Arquivos, dependências e passos ...
Riscos, isolamento e reversão ...
Critérios de aceite e evidências ...
```

Copie o comando /aprovar com o código do último plano. Apenas a conta GitHub Alorencatto (ID 71663475) pode converter, revisar e aprovar. Use essa conta exclusivamente para aprovações humanas, nunca empreste seu token aos bots. O fluxo identifica a conta, não distingue uma pessoa de uma automação usando o mesmo token. /planejar regenera o rascunho inicial. Editar título ou corpo invalida o código. Não edite o escopo após iniciar o agente, interrompa-o primeiro.

**Desenvolvimento.** O Cursor Cloud ou o bot do Orca recebe a demanda aprovada, em branch própria e com PR. O aceite HTTP da API ou do webhook não confirma implementação nem abertura de PR. No Orca, a issue registra o encaminhamento e o bot marca o início. Verifique a execução, o CI no GitHub e o preview. Aplique revisão humana e faça o merge apenas após validação. Remova ai:running ao encerrar. E2E continua manual. Não há monitor contínuo, retry automático ou limite global de paralelismo. Para o piloto aprove uma issue por vez.

**Pausa.** Adicione ai:pause para bloquear novos disparos, defina PRATIO_CURSOR_ENABLED como false ou PRATIO_ORCA_ENABLED como false. Isso não cancela agentes em andamento. Em falha do Orca, consulte as chamadas do webhook e a sessão antes de remover ai:blocked, ai:local e ai:running. Em falha do Cursor, consulte o Cursor antes de remover as travas. O ID de agente cloud é determinístico por issue. O `execution_id` do Orca é estável por aprovação. Um conflito exige reconciliação manual. Continue no agente existente ou crie uma nova demanda vinculada. Não repita aprovações em sequência. A fila de concorrência do Actions pode substituir eventos pendentes. Resultado incerto de webhook não deve ser reenviado sem conferir a execução anterior.

## Prompt para o planejador

Leia a demanda do Pratio, AGENTS.md, as seções relevantes de docs/produto-saas.md e os arquivos relacionados. Confira se já houve entrega e quais dependências continuam abertas. Escreva uma proposta de plano com objetivo, RF, exclusões, arquivos afetados, sequência, testes, risco, isolamento de tenant e reversão. Identifique perguntas de produto. Entregue a proposta ao Augusto. Não aprove, não execute e não utilize credenciais do proprietário. Em incidente separe hipótese, evidência e causa confirmada.
