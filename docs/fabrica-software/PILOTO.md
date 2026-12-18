# Piloto controlado

Antes de habilitar o Cursor Cloud mantenha PRATIO_CURSOR_ENABLED=false. Mantenha PRATIO_ORCA_ENABLED=false até o webhook estar configurado. Não execute o monitoramento legado `.ai/mac.py`. Use uma demanda fictícia de documentação, sem dados reais. O planejamento por agentes pode consumir créditos mesmo em simulação.

1. Cadastre em Suporte uma dúvida sobre o manual da cozinha com evidência fictícia. Peça ao Hermes a conversão autorizada para revisão do manual. Confira a ligação entre as duas issues. Repita em Comercial para um escopo aceito e sanitizado, sem enviar mensagem externa.
2. Com Openbot selecionado, verifique ai:planning. Execute a leitura da fila. Confira número, ticket e escopo. Processe um plano conforme .ai/openbot.md. Espere ai:review-plan. Se o usuário estiver incorreto ou o ticket for antigo, a proposta deve ser ignorada.
3. Peça um ajuste ao Hermes. Confirme que a versão antiga não libera o desenvolvimento enquanto a nova estiver em análise. Confira o plano novo e os critérios de aceite.
4. Peça o comentário de aprovação cloud e publique como proprietário. Com cloud desligado a resposta deve indicar simulação. Não há entrega real nessa etapa.
5. Para o primeiro PR real, escolha apenas uma rota. Habilite cloud com a chave, ou configure o webhook do Orca conforme ORCA.md e aprove `orca-claude` ou `orca-codex`. Reaprove a versão atual. Verifique branch, PR, diff, testes, isolamento do preview e ausência de alterações em workflows. O teste de integração real com o Orca só termina depois de conferir a chamada do webhook, o início marcado pelo bot e o PR.
6. Antes do merge, valide o comportamento no preview e avalie reversão. Depois verifique Vercel e atualize as issues de origem. Registre links e pendências.
7. Para testar Grok Bot, use outra issue e troque conforme o guia. Uma resposta atrasada do Openbot não deve ser aceita na fila do Grok Bot.

Se algo falhar, aplique ai:pause e confira Actions, ticket, conta técnica, comentários, sessão do executor e PR. O modo manual não cancela tarefas ativas. Interrompa-as no próprio executor antes de remover travas. Em incidente de implantação siga a reversão do produto, inclusive avaliação de migrations.
