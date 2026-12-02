# ADR 0019 — Convites de equipe por link (RF-008)

## Contexto

O modelo `Convite` já existia, mas somente a associação do Dono era utilizável. RF-008 precisa permitir que o Dono compartilhe um link com expiração e uso único, sem depender de envio de e-mail.

## Decisão

- O token tem 32 bytes aleatórios, só o hash SHA-256 fica no banco e o link expira em sete dias.
- O convite pode ser aceito por cadastro ou por uma conta existente; o e-mail da conta precisa coincidir com o e-mail convidado.
- O aceite ocorre em transação, cria ou reativa a `Membership`, marca `aceitoEm` e grava `AuditLog`.
- O aceite troca o tenant ativo da sessão para que a pessoa entre imediatamente no negócio convidante.
- Convites pendentes contam no limite de membros quando o tenant possui assinatura e plano configurados. Tenants sem assinatura (piloto) não recebem limite artificial.
- O último Dono ativo não pode ser removido ou rebaixado. O Dono pode promover outro membro.

## Consequências

O link precisa ser tratado como credencial por quem o recebe. A tela de equipe mostra membros ativos, convites pendentes, alteração de papel e remoção; não há papéis personalizados nem SSO.
