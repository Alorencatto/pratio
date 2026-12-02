# ADR 0036 — Licença e redistribuição da TACO

- **Status:** bloqueada para importação comercial
- **Data da verificação:** 2026-12-02
- **Escopo:** RF-105, importação e redistribuição de dados nutricionais no Pratio

## Evidência consultada

- **Fonte:** Núcleo de Estudos e Pesquisas em Alimentação (NEPA) / Universidade Estadual de Campinas (UNICAMP).
- **Publicação:** *Tabela Brasileira de Composição de Alimentos — TACO, 4ª edição revisada e ampliada*, Campinas, 2011.
- **URL oficial consultada:** <https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf>
- **Contato publicado na obra:** `taco@unicamp.br`.
- **Termo publicado:** a obra permite reprodução total ou parcial desde que a fonte seja citada.

## Decisão

O termo publicado é registrado como evidência de atribuição, mas não será interpretado silenciosamente como autorização específica para incorporar, hospedar e redistribuir os dados da TACO dentro de um SaaS comercial multi-tenant.

A importação de dados reais da TACO fica bloqueada até obter confirmação escrita do NEPA/UNICAMP que cubra, explicitamente:

1. incorporação dos dados em uma aplicação SaaS comercial;
2. armazenamento no banco de dados do serviço;
3. exposição dos valores derivados a clientes/tenants;
4. redistribuição de dados originais ou derivados e limites dessa redistribuição;
5. texto de atribuição exigido e eventual obrigação de disponibilizar a licença.

Até essa confirmação, o código pode validar o contrato do importador usando somente fixtures sintéticas e pode suportar fontes autorizadas alternativas. Não deve conter dump, CSV, planilha ou seed real da TACO.

## Dados a guardar quando houver autorização

Cada importação deverá registrar fonte, edição/versão, URL, data de acesso, checksum SHA-256 do artefato original, evidência da autorização, data da verificação, responsável pela verificação e texto de atribuição. O checksum deve impedir a importação silenciosa de um arquivo diferente sob a mesma versão.

Uma nova versão, mudança de termos ou alteração do checksum exige nova verificação antes de qualquer importação. Reimportações do mesmo checksum são idempotentes.

## Consequência

O estado `termosVerificados = false` ou a ausência da data de verificação deve falhar antes de qualquer transação de banco. O produto não deve anunciar “TACO disponível” enquanto este ADR permanecer bloqueado.
