Comece pela [arquitetura](ARQUITETURA.md) e pelo [guia de ativação](hermes-grokbot.md).

# Escolha do executor

Depois de instalar, revisar e integrar o PR, atualize seu clone local da main. Use uma cópia confiável do Pratio e GitHub CLI autenticado, com permissão para consultar e comentar issues e alterar labels. A conta do proprietário é a única autorizada a aprovar. Não dê aos agentes credenciais do proprietário. Use uma conta de desenvolvimento separada e limitada ao repositório, sem produção, em máquina ou perfil isolado. O worktree isola alterações de código, não credenciais nem o restante do Mac.

Na issue do GitHub, no campo de novo comentário, copie apenas uma das linhas sugeridas no plano. A barra é uma convenção do workflow. Não digite no terminal. Substitua o código de exemplo pelo exibido pelo bot.

- `/aprovar 0123456789abcdef cloud` chama a API do Cursor, dependendo da chave e da variável de ativação.
- `/aprovar 0123456789abcdef cursor-local` inicia o CLI do agente no Mac em worktree próprio. A pasta pode ser aberta no editor. Não injeta mensagens no chat da IDE.
- `/aprovar 0123456789abcdef orca-claude` abre um worktree no Orca com Claude Code.
- `/aprovar 0123456789abcdef orca-codex` abre um worktree no Orca com Codex.

## Configurar o Mac

No Terminal, dentro do clone atualizado, execute `gh auth status`. Confira o CLI instalado com `agent --help` ou `cursor-agent --help` e a autenticação do agente. O script usa agent por padrão. Para outro executável compatível use `export PRATIO_CLI=cursor-agent` ou `export PRATIO_CLI=grok` conforme sua instalação. A interface esperada é -p PROMPT e opcionalmente --model ID. Defina `export PRATIO_MODEL='ID_REAL'` para trocar o modelo do CLI antes de iniciar. Para também abrir a pasta no editor instale o comando cursor e use `export PRATIO_OPEN_EDITOR=1`.

Com o Orca aberto e o Pratio cadastrado, rode `orca repo list --json`. Confira a pasta do Pratio e defina `export ORCA_REPO_ID='ID_REAL'`, sem o prefixo id:. Garanta que a base do projeto é main atualizada. Configure os modelos e autentique cada agente no próprio Orca. Confirme `orca worktree create --help` com suporte a --agent, --prompt e --setup. A criação pula hooks de setup, portanto instale dependências conforme o projeto. O ID é uma configuração de confiança. Usar o de outro projeto inicia o agente na pasta errada.

Teste a fila sem iniciar agentes com `python3 -B .ai/mac.py`. Para consumir de fato execute `python3 -B .ai/mac.py --executar`. Deixe esse terminal ativo. Pare com Ctrl+C. O processamento é por consulta a cada 60 segundos, em um único Mac. A opção cloud é independente. As opções locais funcionam mesmo com PRATIO_CURSOR_ENABLED=false. Não existe troca automática para cloud. O Mac deve estar acordado, com rede. Ferramentas e modelos podem exigir permissões ou incorrer em custos de API. Não há autorização irrestrita de comandos.

A label ai:local indica espera. A reserva por issue fica em ~/.pratio-fabrica. Uma sessão iniciada não comprova entrega. Confira o agente e o PR no GitHub. Se ocorrer falha, cheque se existe execução, branch ou PR antes de recuperar manualmente. Não retire reservas de execuções ativas. O script não publica alterações por conta própria, solicita ao agente push e PR. Pode haver pedidos interativos. Use o piloto de documentação primeiro.

Esta versão substitui o pacote original ainda não instalado. Se já o instalou, aplique as diferenças em nova branch em vez de repetir instalar.sh. Rode bash .ai/configurar.sh para incluir ai:local.
# Pratio • Operação das fases 1 e 2

## Antes de ativar

O instalador externo publica um PR, cria as labels ausentes, vincula o Project pessoal Pratio — Fábrica e adiciona até 500 issues abertas. O Project deve permanecer privado. Caso a configuração pare, execute `bash .ai/configurar.sh` no clone indicado pelo instalador. Não repita o push. Não há mudanças de schema ou de produto.

1. Revise o PR, o acesso do GitHub Actions e a proteção de main. Exija PR e CI. Proteja workflows e .ai contra alterações não revisadas. Se o PR for criado na sua própria identidade, valide quem poderá aprová-lo. Garanta que preview da Vercel use Postgres separado, inclusive para prisma migrate deploy. Não disponibilize segredos de produção ao agente.
2. Após merge, no Project habilite Workflows → Auto-add para Alorencatto/pratio com filtro is:issue is:open. Crie três vistas por label pilar:comercial, pilar:projetos e pilar:suporte. Agrupe por Etapa. Os campos personalizados são manuais nestas fases. Issues antigas exigem uma label de pilar para entrar no fluxo.
3. Teste com uma issue fictícia de documentação e sem chave. A aprovação deve registrar simulação. Verifique o histórico de Actions. Testes offline com `python3 -B .ai/test_fabrica.py`.
4. Conecte o Cursor Cloud ao repositório e configure ambiente Node 24 e pnpm. Confirme limites de cobrança e acesso à API. Não habilite um segundo gatilho por label ou comentário no Cursor. GitHub Actions chama diretamente POST https://api.cursor.com/v1/agents. Documentação em https://cursor.com/docs/cloud-agent/api/endpoints.
5. No terminal autenticado, guarde a chave pelo prompt oculto. Depois habilite a execução. Nunca publique chaves em issues.

```bash
gh secret set CURSOR_API_KEY -R Alorencatto/pratio
gh variable set PRATIO_CURSOR_ENABLED --body true -R Alorencatto/pratio
```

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

**Desenvolvimento.** O Cursor recebe o plano aprovado, com solicitação de branch própria e PR. O aceite da API não confirma implementação nem abertura de PR. Verifique a execução no Cursor, o CI no GitHub e o preview. Aplique revisão humana e faça o merge apenas após validação. Remova ai:running ao encerrar. E2E continua manual. Não há monitor contínuo, retry automático ou limite global de paralelismo. Para o piloto aprove uma issue por vez.

**Pausa.** Adicione ai:pause para bloquear novos disparos ou defina PRATIO_CURSOR_ENABLED como false. Isso não cancela agentes em andamento. Em falha, consulte o Cursor antes de remover ai:blocked e ai:running. O ID de agente é determinístico por issue. Um conflito 409 exige reconciliação manual. Continue no agente existente ou crie uma nova demanda vinculada. Não repita aprovações em sequência. A fila de concorrência do Actions pode substituir eventos pendentes.

## Prompt para o planejador

Leia a demanda do Pratio, AGENTS.md, as seções relevantes de docs/produto-saas.md e os arquivos relacionados. Confira se já houve entrega e quais dependências continuam abertas. Escreva uma proposta de plano com objetivo, RF, exclusões, arquivos afetados, sequência, testes, risco, isolamento de tenant e reversão. Identifique perguntas de produto. Entregue a proposta ao Augusto. Não aprove, não execute e não utilize credenciais do proprietário. Em incidente separe hipótese, evidência e causa confirmada.
