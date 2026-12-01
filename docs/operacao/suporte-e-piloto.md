# Procedimento de Operação do Piloto e Suporte (RF-010 / #27)

## 1. Acesso ao Backoffice
- Apenas usuários com `User.superAdmin = true` acessam `/admin` e `/api/v1/admin/**`.
- Usuários comuns recebem `403` na API e redirecionamento para `/hoje` nas páginas.

## 2. Convite de produtor em CORTESIA (sem edição direta no banco)
1. Acesse `/admin` e clique em **Convidar produtor (cortesia)**.
2. Informe nome do negócio, e-mail do dono, tipo de operação e plano (`pro` recomendado para o piloto).
3. O sistema cria `Tenant (ATIVO)`, `ConfigFinanceira`, `AssinaturaSaas (CORTESIA)` e `Convite (DONO)` com validade de 7 dias, armazenando apenas o hash SHA-256 do token.
4. Compartilhe o link gerado (`/convite?token=...`) com o produtor (também enviado por e-mail quando SMTP/Resend estiver configurado).
5. Ao aceitar, o produtor define nome e senha, recebe `emailVerifiedAt` preenchido e entra direto no onboarding.

## 3. Registro manual de cobrança Pix do piloto
1. Na tabela de negócios em `/admin`, abra **Operar → Registrar Pix do piloto**.
2. Informe valor em reais, data do pagamento (`AAAA-MM-DD`), referência/ID do Pix e observação opcional.
3. O lançamento é salvo de forma imutável em `AuditLog` (`entidade = "CobrancaPiloto"`, `acao = "REGISTRAR_PIX_MANUAL"`) com o `userId` do operador.

## 4. Suporte com impersonação auditada
1. Só inicie impersonação com autorização prévia do produtor (ex.: ticket ou mensagem registrada).
2. Em `/admin`, abra **Operar → Entrar como suporte** e preencha o **motivo obrigatório** (mín. 5 caracteres).
3. O acesso dura no máximo **30 minutos**, fica restrito à sessão atual do `superAdmin` e exibe um banner fixo no topo do painel com o nome do negócio, ator original, motivo e horário de expiração.
4. Ao terminar, clique em **Encerrar suporte** no banner. Tanto o início (`IMPERSONACAO_INICIAR`) quanto o encerramento (`IMPERSONACAO_ENCERRAR`) ficam gravados em `AuditLog` no tenant alvo e consultáveis via `GET /api/v1/admin/tenants/:id/auditoria`.
