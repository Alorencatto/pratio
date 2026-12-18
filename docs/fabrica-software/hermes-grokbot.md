# Integração do Hermes com Openbot ou Grok Bot

Execute os comandos deste guia na raiz do clone atualizado de Alorencatto/pratio, após integrar o PR. Os arquivos já podem ser consultados em payload/ no ZIP.

## 1. Separe as identidades

O proprietário Alorencatto (71663475) valida o plano e publica a aprovação. Use uma conta técnica do Hermes e outra do planejador, ambas diferentes do dono. Ao trocar de planejador, prefira identidades separadas. Restrinja tokens ao Pratio. O planejador precisa ler o código e comentar em issues. O Hermes precisa escrever issues e ler PRs. Use perfis isolados e conceda só as ferramentas necessárias. Um arquivo de instruções não isola credenciais. As ações de desenvolvimento são de uma identidade diferente. Não exponha a sessão gh do dono aos agentes.

## 2. Instale o Hermes

No perfil correto defina HERMES_HOME se necessário e execute `bash .ai/hermes-instalar.sh`. Configure PRATIO_HERMES_TOKEN no gerenciador de segredos do perfil e abra uma sessão nova. Se a skill já existir, compare os arquivos locais com .ai/hermes/ e atualize a cópia revisada. Solicite “Mostre o painel do Pratio”. Para testar o cliente diretamente no ambiente da conta técnica, execute `python3 -B .ai/hermes/scripts/pratio.py painel`. Não configure o token no repositório.

## 3A. Openbot por fila do GitHub

Use esta opção se o seu Openbot consegue iniciar comandos locais e ler e escrever via stdin. O cliente incluído independe da API nativa do Openbot. Não requer webhook externo ou Grok Bot.

1. No terminal do proprietário rode `bash .ai/conectar.sh openbot`. Informe os logins GitHub técnicos do Openbot e Hermes. O script configura PRATIO_OPENBOT_ID, PRATIO_HERMES_ID e PRATIO_PLANNER=openbot nas variáveis do Actions.
2. Use um clone confiável da main para o Openbot. Configure no ambiente privado desse agente PRATIO_OPENBOT_TOKEN (token pessoal restrito da conta técnica) e PRATIO_OPENBOT_ID (ID numérico da mesma conta, obtido com `gh api users/LOGIN --jq .id`). A variável do Actions não é propagada ao Mac. O cliente consulta /user e exige uma conta de usuário compatível.
3. Copie .ai/openbot.md como instrução no Openbot. Peça “Planejar fila do Pratio”. O comando de leitura é `python3 -B .ai/openbot.py fila`. Uma fila vazia não produz saída. A resposta é publicada com `python3 -B .ai/openbot.py enviar NUMERO TICKET < plano.md`. O arquivo plano.md é um exemplo de entrada local temporária. Não o versione. O texto vai ao GitHub e deve estar sanitizado.
4. Só após o teste, se a instalação permitir, crie uma rotina para “Planejar fila do Pratio” a cada 10 minutos em um único agente. A instalação e o agendamento são manuais. Sem rotina a fila aguarda a consulta. GitHub Actions não consegue iniciar seu aplicativo local diretamente.
5. Sem acesso ao terminal, use o modo manual abaixo. Se a sua distribuição tiver uma integração GitHub própria, também pode ler a última solicitação pratio-openbot do github-actions[bot] e publicar /proposta TICKET com plano completo na linha seguinte, desde que a autoria corresponda à conta configurada. Nunca forneça credenciais ao chat.

## 3B. Grok Bot por webhook

Como alternativa, use a instrução .ai/grokbot.md para criar uma rotina no Grok Bot com a conta GitHub técnica. Confira o disparo e a autoria dos comentários. Rode `bash .ai/conectar.sh grokbot`. Informe logins, URL HTTPS e somente a chave da rotina, sem Bearer. Os segredos PRATIO_GROK_URL e PRATIO_GROK_TOKEN ficam no GitHub Actions. O webhook leva repo, issue e ticket. O retorno HTTP só confirma recebimento. Aguarde a proposta na issue.

## 3C. Manual e troca de provedor

`bash .ai/conectar.sh manual` desativa novos pedidos externos. Na primeira instalação sem variáveis, o modo é manual. Sem PRATIO_PLANNER e com PRATIO_GROK_ID legado, preserva-se Grok Bot. No manual o rascunho é baseado em regras. Para usar um plano produzido em qualquer chat, revise-o e publique um comentário novo na issue com /plano na primeira linha e o plano INTEGRAL nas próximas. O Hermes continua disponível se já configurado.

Para trocar, pause a rotina antiga, finalize aprovações já em curso e execute a outra opção de conectar.sh. Em cada issue em planejamento comente /planejar como proprietário para emitir outro ticket. Propostas de tickets anteriores serão ignoradas. Planos já publicados não são revogados pela troca. A troca não apaga segredos antigos nem cancela sessões iniciadas. Remova credenciais que não pretende reutilizar.

## 4. Operação

Peça ao Hermes “Cadastre em Projetos uma revisão do manual de produção, sem mudar código, e exija que os exemplos de tela sejam conferidos”. Depois “Inclua um teste de leitura no plano da issue N”. Quando a nova proposta chegar, diga “Mostre o plano” e “Quero aprovar essa versão no Orca com Claude”. O Hermes prepara o comentário. Confira versão e destino e publique pessoalmente no GitHub. O Actions encaminha ao webhook do Orca; não inicie `.ai/mac.py`. Dúvidas sobre o plano precisam ser resolvidas antes da aprovação. Para revisões na própria issue, /ajustar na primeira linha e o comentário de revisão abaixo. A configuração do bot e do webhook está em [ORCA.md](ORCA.md).

Opcionalmente solicite ao Hermes um resumo privado às 7h de São Paulo nos dias úteis. O pacote não agenda nem envia mensagens automaticamente.
