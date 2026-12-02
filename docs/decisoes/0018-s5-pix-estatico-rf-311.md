# 0018 — Pix estático com QR e copia e cola (RF-311)

- Status: aceita (implementação da proposta S5.1, issue #13; aprovada pelo dono do produto em 2026-12-01).
- Data: 2026-12-01.
- Contexto: o RF-305 só exibia a chave Pix em texto; o cliente digitava chave e valor. A seção 22.5.2 pedia o BR Code estático como complemento logo após a S6, com o identificador provisório RF-311 e a exigência de conferir o padrão vigente. Conferido no Manual de Padrões para Iniciação do Pix (BCB, versão 2.10.0, seção 2.6) e no Manual do BR Code. Não é RF-306: não há cobrança dinâmica, gateway nem webhook.
- Decisão:
  1. **RF-311 entra na seção 5.4** (MVP). Gerar o código nunca confirma pagamento: `statusPagamento` e `status` do pedido só mudam por ação manual (RF-305, RF-404).
  2. **Função pura em `lib/domain/pix.ts`** (sem banco): normaliza a chave, gera o payload e calcula o CRC. Campos emitidos: `00`, `26` (GUI `br.gov.bcb.pix` e chave), `52` (`0000`), `53` (`986`), `54` (valor, só se maior que zero), `58` (`BR`), `59` (nome), `60` (cidade), `62-05` (txid) e `63` (CRC-16/CCITT-FALSE, polinômio `0x1021`, inicial `0xFFFF`). O campo `01` é omitido, como no exemplo oficial da seção 2.6.3 do manual. O teste reproduz esse exemplo byte a byte (CRC `1D3D`).
  3. **Tipos de chave aceitos:** CPF e CNPJ (numérico e alfanumérico, que a Receita adotou em julho de 2026; o dígito verificador usa o código ASCII menos 48), e-mail, telefone com DDD (gravado em E.164) e chave aleatória (UUID). A chave é validada ao salvar e gravada normalizada. Com máscara de CPF ou CNPJ, o texto só é aceito como documento: erro de digitação não vira telefone. Chave legada fora do padrão continua gravável pelo serviço, mas deixa de gerar QR.
  4. **Recebedor:** `Tenant.pixNomeRecebedor` (até 25 caracteres) e `Tenant.pixCidadeRecebedor` (até 15), opcionais. Para o BR Code viram ASCII sem acentos nem símbolos. Sem os dois campos (ou com chave inválida) o QR não aparece e a página mantém a chave em texto, como antes. Não bloqueamos o salvamento de quem só informou a chave.
  5. **Valor:** saldo exato do pedido em centavos inteiros (`saldoDoPedido`: total menos pagamentos confirmados), formatado sem ponto flutuante. Pedido quitado ou cancelado não gera código.
  6. **txid (`62-05`):** `PED` + número sequencial do pedido com 6 dígitos (`PED000042`). É estável por pedido e único por negócio. O token público do acompanhamento não é usado, porque é secreto. O padrão permite só letras e números, até 25 caracteres.
  7. **Onde aparece:** a página `/{slug}/pedido/{token}`, que o checkout abre ao confirmar o pedido e que serve de acompanhamento. O QR é gerado no servidor (`qrcode`, data URL) e há o botão "Copiar código Pix". `GET /api/public/pedidos/:token` passa a devolver `pix: { copiaECola, valorCentavos } | null`, sem expor pagamentos.
  8. **Privacidade:** a chave Pix já era pública na confirmação. O log de auditoria continua registrando a chave só como `[alterada]`; nome e cidade do recebedor não são sensíveis.
- Migration: `20261201140000_s5_pix_estatico_recebedor`, aditiva (duas colunas `TEXT` opcionais em `tenants`).
- Consequências:
  - Quem salvava uma chave em texto livre (por exemplo `minha-chave`) passa a receber erro de validação ao salvar a configuração até informar uma chave válida.
  - Os campos `pixNomeRecebedor` e `pixCidadeRecebedor` são obrigatórios no corpo de `PUT /api/v1/negocio`, como os demais campos do formulário (podem ir vazios).
  - Reverter exige remover as duas colunas e o uso em `lib/services/vitrine-publica.ts` e na página de acompanhamento; nenhum dado existente é apagado.
  - Fora do escopo: sinal e saldo (RF-413, issue #14), Pix dinâmico e webhook (RF-306, F2) e exibir o QR no detalhe interno do pedido.
- Validação: o E2E não é gate (D51, ADR 0017); o dono do produto valida a leitura do QR em um banco real.
