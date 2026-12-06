# Módulo Equipe — time, hierarquia e acessos

**Status:** proposta para aprovação · **Data:** 2026-12-02
**Referências:** RF-008, seção 8.4, D45, D56, ADR 0019
**Regra:** nenhum código antes da aprovação deste documento.

---

## 1. Por que

O módulo hoje é um formulário e uma tabela. Ele permite gerar um link, mas não permite **montar um time**.

O que existe de fato:

- Uma tela de 84 linhas com e-mail + papel → link; tabela de membros; lista de convites.
- O convite **nunca é enviado**: o dono copia o link e leva para fora do produto.
- Não há como cancelar, reenviar ou recuperar um convite. Convite expirado simplesmente some da lista.
- Não há detalhe do membro, nem "desde quando", nem o que ele já acessou.
- **Hierarquia não existe no modelo**: `Membership` guarda apenas `papel`.
- A matriz de acessos (seção 8.4) está no documento, não na tela.
- O limite de membros do plano já é respeitado.

Resultado: o dono não consegue organizar quem trabalha onde, não consegue entregar o acesso sem sair do produto e não consegue explicar o que cada pessoa pode fazer.

## 2. O que o dono passa a conseguir

1. **Montar o time**: criar setores, indicar líderes e colocar cada pessoa no seu setor.
2. **Chamar pessoas**: convidar e enviar o link por e-mail (pelo próprio Pratio), WhatsApp ou cópia, com status visível.
3. **Entender acessos**: ver em linguagem simples o que cada papel pode e não pode fazer — inclusive no momento de convidar e na página de aceite.
4. **Corrigir sem sair da tela**: trocar papel ou setor, remover, reenviar, cancelar convite.

## 3. Decisão de desenho

Três leituras foram consideradas para "hierarquia":

| Opção | O que é | Custo | Problema |
| --- | --- | --- | --- |
| **A. Retrato por papel** | Organograma derivado do papel | Baixo | "Montar" vira só trocar papel, que já existe |
| **B. Linha de reporte** | `liderId` por pessoa, quem responde a quem | Médio | Sem fluxo de aprovação, é hierarquia sem consequência |
| **C. Setores com líder** | Agrupar pessoas por área e indicar o responsável | Médio | Exige modelo novo e ADR |

**Escolhido: C.** Setores são como o negócio pensa ("cozinha", "atendimento", "entrega"), dão algo real para o dono montar e não prometem um poder que o produto não tem.

**Regra estruturante:** *papel define acesso; setor define organização. Líder de setor não herda acesso.* Essa regra aparece na interface, no guia de acessos e no teste.

## 4. Escopo

### Dentro

- Modelo `Setor`, vínculo do membro ao setor e líder por setor.
- CRUD de setores pelo Dono.
- Convite com setor, envio por e-mail, WhatsApp e link, status, reenvio e cancelamento.
- Organograma simples (Dono → setores → pessoas) na tela de equipe.
- Guia de acessos por papel, com matriz comparativa e resumo no convite/aceite.
- Auditoria de todas as ações e testes de isolamento.

### Fora (não entra nesta entrega)

- Papéis personalizados, permissões por pessoa e herança de acesso por liderança.
- Aprovações por hierarquia (ex.: desconto acima do limite passar pelo gerente).
- Sub-setores, múltiplos níveis ou membro em vários setores.
- Convite por SMS, SSO ou convite por domínio de e-mail.
- Editar o e-mail de um convite (cancela e cria outro).
- Ver o link de um convite antigo (impossível por desenho: só o hash fica no banco).
- Tela de histórico completo de auditoria (segue no backoffice/log).

### Anti-goals

- Fazer o dono acreditar que promover alguém a líder dá acesso novo.
- Trocar a tabela por um gráfico bonito que não permite ação nenhuma.
- Duplicar a matriz de acessos em texto solto que envelhece.

## 5. Modelo de dados

### 5.1 `Setor` (novo)

```prisma
model Setor {
  id        String   @id @default(cuid())
  tenantId  String
  nome      String
  liderId   String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  tenant  Tenant       @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  lider   Membership?  @relation("LiderancaDoSetor", fields: [liderId], references: [id], onDelete: SetNull)
  membros Membership[] @relation("SetorDoMembro")

  @@unique([tenantId, nome])
  @@index([tenantId])
  @@map("setores")
}
```

- `nome` único por negócio, comparado sem diferenciar maiúsculas na aplicação.
- `liderId` aponta para `Membership` (não para `User`): liderança é sempre dentro daquele negócio, e só aceita **membro ativo do próprio setor**.
- `Setor` entra em `MODELOS_COM_TENANT` e é validado pelo teste que compara com o schema.

### 5.2 `Membership` (alterações)

```prisma
setorId String?
setor   Setor? @relation("SetorDoMembro", fields: [setorId], references: [id], onDelete: Restrict)
setoresLiderados Setor[] @relation("LiderancaDoSetor")

@@index([tenantId, setorId])
```

- `setorId` nulo = "Sem setor".
- `onDelete: Restrict` impede apagar setor com gente dentro (a regra é explícita na aplicação).

### 5.3 `Convite` (alterações)

```prisma
setorId     String?
enviadoEm   DateTime?
canceladoEm DateTime?
setor       Setor? @relation(fields: [setorId], references: [id], onDelete: SetNull)

@@index([tenantId, setorId])
```

- Status derivado, sem coluna nova: `pendente`, `expirado`, `aceito`, `cancelado`.
- Convite aceito copia o `setorId` para a `Membership`.
- Se o setor for apagado entre o convite e o aceite, `setorId` fica nulo e o aceite continua válido.

### 5.4 Migração

- Nome sugerido: `20261202160000_equipe_setores`.
- Cria `setores`, adiciona as colunas nulas. Sem backfill: todo mundo começa "Sem setor".
- Nenhum dado existente muda de comportamento.

## 6. Regras de negócio

### Setores

1. Só o **Dono** cria, renomeia, define líder e apaga (seção 8.4).
2. Nome obrigatório, 2–40 caracteres, único no negócio (sem diferenciar maiúsculas).
3. Líder é opcional e precisa ser **membro ativo do próprio setor**; cada setor tem no máximo um líder e cada pessoa lidera no máximo o seu setor.
4. Cada membro pertence a **no máximo um setor**.
5. Mover um membro que lidera o setor de origem limpa a liderança, com aviso na interface.
6. Apagar setor com membros **ativos** é recusado (`409 SETOR_COM_MEMBROS`); a interface oferece mover as pessoas para outro setor e então apagar.
7. Ao desativar um membro, a mesma transação limpa `setorId` e qualquer liderança dele (setores ficam sem líder), com aviso antes de remover. Membro reativado volta como "Sem setor".
8. **Dono não é atribuído a setor.** O organograma tem duas camadas: Dono(s) no topo e setores com o restante do time. Ao promover alguém a Dono, o diálogo avisa que a pessoa sai do setor e a transação limpa `setorId` com auditoria.
9. Sem ordenação manual no v1: ordem alfabética pt-BR.
10. Sem limite de setores por plano; o limite do plano continua sendo de membros.

### Convites

1. Continua valendo o RF-008: token de 32 bytes, hash no banco, uso único, 7 dias, e-mail precisa coincidir.
2. Convite pode carregar `papel` e `setorId`; os dois são aplicados no aceite. Convite com papel **Dono** não aceita setor e, no aceite, entra como Dono sem setor.
3. Envio por e-mail usa a infraestrutura existente (`enviarEmail`: Resend em produção, SMTP/Mailpit local). **Falha de e-mail não desfaz o convite**: a resposta informa `emailEnviado: false` e a tela mostra o link para copiar.
4. O link só é exibido na criação e no reenvio. Depois disso, não há como recuperá-lo (só existe o hash). A tela explica isso.
5. **Reenviar** funciona para convite **pendente e expirado**: gera token novo, invalida o anterior, renova a validade por 7 dias e registra auditoria. Intervalo mínimo de 60 s entre reenvios do mesmo convite.
6. Convite **cancelado ou aceito não é reenviável**; nesses casos a única ação é criar um convite novo.
7. Convite expirado aparece como "Expirado" com ação "Gerar novo link" (mesmo caminho do reenvio). `CONVITE_EXPIRADO` é erro de **aceite**, não de reenvio.
8. **Cancelar** grava `canceladoEm`, libera a vaga no limite do plano e registra auditoria.
9. Convites aceitos e cancelados ficam visíveis por 30 dias em "Histórico recente".
10. Convites pendentes continuam contando no limite do plano (RF-007); expirados e cancelados não contam.

### Papéis

Nada muda na matriz de acesso. Continuam cinco papéis fixos e as regras já implementadas em `lib/domain/permissoes.ts` e nos serviços.

**Ponto de atenção documental:** a seção 8.4 não diz explicitamente que o Atendente vê o catálogo, mas o código permite (ele precisa dos produtos para criar pedido). O guia de acessos segue o **comportamento decidido em §16.1**; onde o código divergir da 8.4, a divergência é resolvida explicitamente, não escondida.

## 7. Telas

### 7.1 `/equipe` — aba **Time**

Desktop, em texto:

```
Equipe                                             [Convidar pessoa]
8 pessoas · 2 convites pendentes · 3 setores

Como o time está organizado                        [Criar setor]

┌ Dono ────────────────────┐
│ Ana Souza · ana@...      │
└──────────────────────────┘

┌ Cozinha ───────────┐  ┌ Atendimento ──────┐  ┌ Entrega ─────────┐
│ Líder: Bruno       │  │ Líder: Carla      │  │ Sem líder        │
│ 3 pessoas          │  │ 2 pessoas         │  │ 1 pessoa         │
└────────────────────┘  └───────────────────┘  └──────────────────┘

Pessoas
┌──────────────────────────────────────────────────────────────────┐
│ Pessoa            Papel        Setor         Desde      Ações    │
│ Bruno Lima        Cozinha      Cozinha       01/12      ⋯        │
│ Carla Dias        Gerente      Atendimento   28/11      ⋯        │
└──────────────────────────────────────────────────────────────────┘

Convites pendentes (2)
┌──────────────────────────────────────────────────────────────────┐
│ cozinha2@... · Cozinha · Cozinha · expira 09/12                  │
│ [Reenviar] [Cancelar]                                            │
└──────────────────────────────────────────────────────────────────┘
▸ Histórico recente
```

- **Resumo** no topo com contagem de pessoas, convites e setores.
- **Organograma** com Dono(s) no topo, um cartão por setor e um cartão "Sem setor" quando houver gente fora. Dono não entra em setor, então ninguém aparece duas vezes.
- Cada cartão de setor mostra nome, líder, quantidade e as pessoas (avatar + nome + papel).
- **Pessoas**: tabela no desktop; papel e setor editáveis na linha; menu `⋯` com "Remover".
- **Convites**: pendentes com status e ações; "Histórico recente" recolhido.
- **Vazios**: sem setor → "Monte a hierarquia" com sugestões (Cozinha, Atendimento, Entrega, Gestão) e "Criar setor"; só o Dono → "Convide a primeira pessoa".

### 7.2 `/equipe` — aba **Acessos**

```
Acessos
Papéis definem o que cada pessoa pode fazer. Setor e liderança não mudam permissões.

[Dono] [Gerente] [Cozinha] [Atendente] [Entregador]

┌ Cozinha ──────────────────────────────────────────────┐
│ Pode                                                  │
│ • Ver pedidos e a produção do dia                     │
│ • Avançar o status até "Pronto"                       │
│ • Ver o catálogo sem custos                           │
│ • Usar estoque e lista de compras sem custos          │
│ Não pode                                              │
│ • Ver custo, margem ou financeiro                     │
│ • Criar, editar ou cancelar pedidos                   │
│ • Ver telefone ou endereço do cliente                 │
│ • Administrar equipe, configurações ou plano          │
└───────────────────────────────────────────────────────┘

▸ Comparar todos os papéis (matriz)
```

- Um cartão por papel, com "Pode" e "Não pode" em linguagem de dono de negócio.
- A matriz completa (capacidade × papel) fica em `Collapsible`, em `Table` no desktop e por papel no celular.
- A mesma fonte alimenta o resumo mostrado no diálogo de convite e na página de aceite.

### 7.3 Diálogo **Convidar pessoa**

1. E-mail.
2. Papel (`Selector`) + `Collapsible` "O que este papel pode fazer".
3. Setor (`Selector`, opcional, com "Sem setor"); fica desabilitado com explicação quando o papel é Dono.
4. `Switch` "Enviar por e-mail" (ligado por padrão).
5. Botão "Criar convite".

Depois de criar:

- `Banner` de sucesso com o link.
- Ações: "Copiar link", "Enviar no WhatsApp", "Enviar por e-mail".
- Aviso: "Por segurança, este link só aparece uma vez."

Se o e-mail falhar: `Banner` de aviso, mantém o link e a ação de copiar.

### 7.4 Diálogo **Criar/editar setor**

- Nome (com sugestões clicáveis no primeiro setor).
- Líder (`Selector` de membros ativos, opcional).
- Salvar.
- Apagar fica no menu `⋯`; com membros, um diálogo explica e oferece "Mover para" antes de apagar.

### 7.5 Página de aceite (`/convites/[token]`)

- Nome do negócio, papel e setor.
- "O que você poderá fazer" com 3–6 itens do guia.
- Botões atuais de entrar/criar conta.

### 7.6 Mobile

- Organograma vira pilha vertical; cada setor é um `Card`.
- Pessoas em `List`/`Item`, não em `Table` (padrão já usado no repositório).
- Convites em cartões com ações de largura total.
- Abas continuam válidas; alvos de toque ≥ 44 px.

### 7.7 Componentes

Usar apenas Astryx, com props conferidas por `pnpm astryx component <Nome> --props` antes de codar: `Layout`, `VStack`, `HStack`, `Card`, `Table`, `List`, `Selector`, `TextInput`, `Switch`, `Button`, `Dialog`, `Collapsible`, `Banner`, `EmptyState`, `MoreMenu`, `StatusDot`, `Avatar`, `TabList`. Nada de `div`, cor ou pixel fixo.

## 8. Guia de acessos

### 8.1 Fonte única

Novo arquivo puro `lib/domain/acessos.ts` (sem banco), com:

```ts
type GrupoDeAcesso = "Operação" | "Catálogo" | "Negócio" | "Administração"
type Capacidade = {
  id: string
  grupo: GrupoDeAcesso
  rotulo: string
  descricao: string
  papeis: readonly PapelMembro[]
  /** Módulo opcional que precisa estar ativo para a capacidade existir. */
  modulo?: "ESTOQUE" | "FINANCEIRO" | "ENTREGAS"
}
export const CAPACIDADES: readonly Capacidade[]
export function capacidadesDoTenant(modulosAtivos: readonly Modulo[]): Capacidade[]
export function resumoDoPapel(papel: PapelMembro, modulosAtivos: readonly Modulo[]): { pode: string[]; naoPode: string[] }
```

A tela, o resumo do convite e a página de aceite leem daqui, **já filtrado pelos módulos ativos do negócio** — um negócio de doces sem Estoque não mostra "Cozinha pode usar estoque". Nada de texto duplicado.

### 8.2 Conteúdo

| Grupo | Capacidade | Dono | Gerente | Cozinha | Atendente | Entregador |
| --- | --- | :---: | :---: | :---: | :---: | :---: |
| Operação | Criar, editar e cancelar pedidos | ✅ | ✅ | — | ✅ | — |
| Operação | Avançar status até "Pronto" | ✅ | ✅ | ✅ | ✅ | — |
| Operação | Registrar saída e entrega | ✅ | ✅ | — | ✅ | ✅ |
| Operação | Confirmar pagamentos | ✅ | ✅ | — | ✅ | — |
| Operação | Estornar pagamentos | ✅ | ✅ | — | — | — |
| Operação | Desconto acima do limite | ✅ | ✅ | — | — | — |
| Catálogo | Ver catálogo (sem custo) | ✅ | ✅ | ✅ | ✅ | — |
| Catálogo | Editar insumos, receitas e produtos | ✅ | ✅ | — | — | — |
| Catálogo | Ver custo e margem | ✅ | ✅ | — | — | — |
| Catálogo | Criar e publicar cardápios | ✅ | ✅ | — | — | — |
| Catálogo | Estoque e movimentações | ✅ | ✅ | ✅ | — | — |
| Catálogo | Produção e lista de compras | ✅ | ✅ | ✅ | — | — |
| Catálogo | Ver custos na lista e exportar | ✅ | ✅ | — | — | — |
| Negócio | Financeiro | ✅ | ✅ | — | — | — |
| Negócio | Cadastro de clientes | ✅ | ✅ | — | ✅ | — |
| Negócio | Ver dados da entrega (endereço, contato e valores) ⚠ | ✅ | ✅ | — | ✅ | ✅ |
| Negócio | Ver plano e assinatura | ✅ | ✅ | — | — | — |
| Negócio | Alterar plano e configurações | ✅ | — | — | — | — |
| Administração | Equipe e convites | ✅ | — | — | — | — |

Linhas com ⚠ estão detalhadas em §16.1: hoje o código mostra ao Entregador contato, taxa e total; a 8.4 diz "só endereço do pedido". A decisão define se o guia mantém ou remove esses campos. "Ver catálogo" para Cozinha e Atendente já é o comportamento do código; a 8.4 precisa refletir isso, e o Entregador deixa de acessar o catálogo.

### 8.3 Resumos por papel (linguagem da tela)

- **Dono** — "Responde pelo negócio: configura tudo, vê todos os números e administra a equipe."
- **Gerente** — "Toca a operação e o catálogo, vê custos e financeiro. Não mexe no plano, nas configurações nem na equipe."
- **Cozinha** — "Vê pedidos e catálogo sem custos, produz, mexe no estoque e na lista de compras. Não cria pedidos, não vê custo, margem, financeiro nem contato do cliente."
- **Atendente** — "Cria e edita pedidos, confirma pagamentos, vê clientes e entregas. Não vê custo, margem, financeiro nem edita catálogo."
- **Entregador** — "Vê as entregas do dia: nome do cliente, endereço, telefone, itens, taxa e total. Não vê custo, margem, financeiro, catálogo nem administra nada." ⚠ (§16.1)

### 8.4 Prevenção de divergência

- `lib/domain/acessos.test.ts` garante: todo papel aparece; Dono tem todas as capacidades; as capacidades ligadas a produção, clientes, entregas, estoque, custo e catálogo batem com os helpers de `lib/domain/permissoes.ts`; módulo inativo remove as capacidades correspondentes.
- O catálogo também expõe `podeVerCatalogo(papel)` em `permissoes.ts`, para que a navegação e as páginas de catálogo usem a mesma regra que o guia (hoje `/produtos`, `/receitas` e `/insumos` não têm guarda de papel).
- A matriz da seção 8.4 do documento passa a apontar para esse catálogo como fonte de verdade.

## 9. APIs

Todas exigem **Dono**, são escopadas por `tenantId` da sessão e auditadas.

| Método | Rota | Uso |
| --- | --- | --- |
| `GET` | `/api/v1/equipe` | Membros (com setor), convites (com status), setores e resumo |
| `POST` | `/api/v1/equipe/convites` | `{ email, papel, setorId?, enviarEmail? }` → `{ id, link, emailEnviado }` |
| `POST` | `/api/v1/equipe/convites/[id]/reenviar` | Rotaciona token e devolve `{ link, emailEnviado }` |
| `PATCH` | `/api/v1/equipe/convites/[id]` | `{ cancelado: true }` |
| `POST` | `/api/v1/equipe/setores` | `{ nome, liderId? }` |
| `PATCH` | `/api/v1/equipe/setores/[id]` | `{ nome?, liderId? }` (`null` remove o líder) |
| `DELETE` | `/api/v1/equipe/setores/[id]` | 204; `409 SETOR_COM_MEMBROS` se houver gente |
| `PATCH` | `/api/v1/equipe/[id]` | `{ papel?, ativo?, setorId? }` (`null` = sem setor) |

Erros previstos: `SETOR_JA_EXISTE`, `SETOR_COM_MEMBROS`, `SETOR_INVALIDO`, `LIDER_INVALIDO`, `CONVITE_JA_EXISTE`, `CONVITE_NAO_ENCONTRADO`, `CONVITE_EXPIRADO`, `LIMITE_DE_MEMBROS`, `ULTIMO_DONO`.

`CONVITE_EXPIRADO` pertence ao aceite (`/api/auth/convites/[token]`), não ao reenvio: reenviar convite expirado é justamente a recuperação.

Regras de implementação:

- `setorId` e `liderId` são validados contra o tenant da sessão **dentro da transação**; nunca confiar no corpo.
- `Setor` entra em `MODELOS_COM_TENANT`; todo acesso via `prismaDoTenant`.
- Toda mutação grava `AuditLog`.

## 10. Convite: canais e textos

- **E-mail** (novo modelo em `lib/integrations/email/modelos.ts`):
  - Assunto: `{quemConvidou} convidou você para a equipe de {negócio} no Pratio`
  - Corpo: nome do convidado, negócio, papel, setor (quando houver), link, validade de 7 dias, aviso "se não esperava, ignore".
  - Texto puro, como os modelos atuais.
- **WhatsApp**: `https://wa.me/?text=` com a mesma mensagem curta + link. Sem coletar telefone.
- **Link**: copiar; no celular, usar a Web Share API quando disponível.

A função `compartilharLink` atual fixa o texto "faça seu pedido"; ganha uma versão com texto próprio, sem alterar o comportamento dos chamadores existentes.

## 11. Auditoria, isolamento e limites

- Ações novas: `CRIAR_SETOR`, `RENOMEAR_SETOR`, `DEFINIR_LIDER`, `ARQUIVAR_SETOR` (ou `APAGAR_SETOR`), `ALTERAR_SETOR_DO_MEMBRO`, `ENVIAR_CONVITE`, `REENVIAR_CONVITE`, `CANCELAR_CONVITE`.
- Teste de isolamento: setor de outro tenant não aparece, não é editável e não pode ser usado em convite (404).
- `MODELOS_COM_TENANT` atualizado; o teste que compara com o schema falha se esquecer.
- Limite do plano: membros ativos + convites pendentes válidos. Cancelar libera; expirar libera.
- Nenhum token de convite em log.

## 12. Mobile e acessibilidade

- Abas "Time" e "Acessos" com `TabList`.
- Organograma é uma lista semântica de seções, não uma imagem.
- Líder é indicado por texto ("Líder: Bruno"), nunca só por cor.
- A matriz vira listas por papel no celular.
- Alvos ≥ 44 px; nada de tabela com rolagem horizontal no celular.

## 13. Documentação e governança

- **Novo RF-011** em `docs/produto-saas.md` (M0): "Hierarquia por setores e guia de acessos" (F2). Recomendado em vez de estender o RF-008, que já está implementado e em revisão.
- Nova decisão **D69** na seção 19 e **ADR 0036** em `docs/decisoes/0036-equipe-setores-e-acessos.md`.
- Atualizar `docs/rastreabilidade.md` (RF-011 → arquivos → testes).
- Atualizar `docs/manual-de-modulos.md`.
- Ajustar a seção 8.4 para refletir a visão de catálogo pelo Atendente, "ver plano" pelo Gerente e o acesso real do Entregador (§16.1), apontando o catálogo como fonte.

## 14. Fatias de entrega

1. **Domínio e dados**: `Setor`, colunas novas, migração, catálogo `acessos.ts` + testes.
2. **Serviços e APIs**: setores, convites (reenviar/cancelar), membro com setor, auditoria, isolamento.
3. **Tela Time**: resumo, organograma, setores (criar/editar/apagar), tabela com setor.
4. **Convites**: e-mail, WhatsApp, status, reenvio, cancelamento, link único.
5. **Acessos**: aba, cartões, matriz, resumo no convite e no aceite; guarda de catálogo em `permissoes.ts`, navegação e páginas; ajuste de contato/valores do Entregador conforme §16.1.
6. **Fechamento**: manual, rastreabilidade, ADR, E2E, `lint`/`typecheck`/`test`/`build`/`astryx doctor`.

Cada fatia é um PR que cita `RF-011` e os testes.

## 15. Riscos

| Risco | Mitigação |
| --- | --- |
| Dono achar que líder tem poder | Texto explícito na tela de setores e no guia |
| Guia divergir do código | Catálogo único + testes de consistência |
| E-mail falhar e o convite parecer perdido | Convite nunca falha por e-mail; link sempre volta |
| Convite expirado "sumir" | Status explícito e ação de gerar novo link |
| Apagar setor e perder a organização | Bloqueio com membros + mover antes |
| Mais um modelo sem isolamento | `MODELOS_COM_TENANT` + teste de vazamento |

## 16. Decisões em aberto

### 16.1 Acesso do Entregador (a única que muda o que se constrói)

O código hoje mostra ao Entregador **nome, endereço, telefone, itens, taxa e total** da entrega, e as páginas de catálogo (`/produtos`, `/receitas`, `/insumos`) abrem para qualquer papel. A seção 8.4 diz "só endereço do pedido" e não dá catálogo ao Entregador.

**Comum às duas opções:** esconder o catálogo do Entregador na navegação e nas páginas, via `podeVerCatalogo(papel)` em `permissoes.ts`. Isso já é uma correção de acesso, não uma preferência.

Fica em aberto o que o Entregador vê da entrega:

- **(a) Seguir a operação real — recomendado.** Manter telefone, taxa e total (o entregador precisa ligar e pode receber na entrega) e atualizar a 8.4. Custo: quase nenhum; o guia fica verdadeiro.
- **(b) Seguir a 8.4 ao pé da letra.** Esconder telefone, taxa e total. Custo: muda o fluxo de entrega (como ligar para o cliente? como cobrar na porta?) e exige decidir a cobrança na entrega.

### 16.2 Formalização no documento

- **Novo RF-011** (recomendado) ou tratar como extensão do RF-008? Só afeta documentação e rastreabilidade.

### 16.3 Resolvidas nesta revisão (eu decidi; corrija se quiser)

- Dono não é atribuído a setor; promoção a Dono limpa o setor com aviso e auditoria.
- Membro desativado sai do setor e perde liderança na mesma transação.
- Reenvio vale para convite pendente ou expirado; cancelado ou aceito exige convite novo.
- Guia de acessos é filtrado pelos módulos ativos do negócio.
- "Ver plano e assinatura" (Dono, Gerente) separado de "alterar plano e configurações" (Dono).
- Estorno é só Dono/Gerente; confirmação de pagamento inclui Atendente.
- Histórico recente de convites (30 dias) entra nesta entrega.
- Setores sugeridos na primeira vez + criação livre.
- Membro em no máximo um setor; sem ordenação manual no v1.
- Gerente não vê a aba Equipe (segue a 8.4).

## 17. O que fica com quem constrói

- Nomes de componentes e props finais (conferir com `astryx component`).
- Textos exatos dos cartões de acesso e das mensagens de erro.
- Ordem visual dos cartões no organograma (alfabética).
- Estratégia de envio de e-mail (síncrono com timeout, sem bloquear o convite).
- Detalhes da migração e do seed.

## 18. Critérios de aceite

- Dono cria, renomeia e apaga setor (sem membros) e define líder.
- Dono coloca e move membros entre setores; "Sem setor" existe.
- Organograma mostra Dono, setores, líderes e pessoas, no desktop e no celular.
- Convite com papel e setor; aceite aplica os dois.
- E-mail de convite chega no Mailpit local e usa Resend quando configurado.
- Link aparece uma vez; reenviar invalida o anterior; cancelar libera a vaga.
- Aba Acessos mostra os cinco papéis e a matriz, coerente com `lib/domain/permissoes.ts`.
- Nenhuma rota vaza setor, membro ou convite de outro tenant.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` e `astryx doctor --built .` passam.
