# ADR 0037 — Rotulagem nutricional no MVP

- **Status:** aceito
- **Data:** 2026-12-02
- **RFs:** RF-210, RF-211, RF-1002

## Contexto

Ficha técnica e etiqueta podem ser geradas a partir do cálculo nutricional persistido, dos ingredientes e da revisão de alergênicos. Uma ficha incompleta é útil para revisão interna, mas uma etiqueta incompleta pode transformar ausência de evidência em declaração regulatória.

## Decisão

1. O checklist do Pratio usa como referência de versão do MVP a **RDC 429/2020**, a **IN 75/2020** e a **RDC 727/2022** para alergênicos. A versão persistida no resultado é `RDC-429-2020_IN-75-2020_RDC-727-2022_MVP-1`.
2. A ficha técnica pode ser emitida como **prévia parcial**. O PDF deve expor claramente seus bloqueios e nunca preencher desconhecidos com zero.
3. A etiqueta só é emitida quando o cálculo está completo e atual, os dez nutrientes do checklist (incluindo açúcares totais e adicionados) têm valor conhecido ou traço explícito por 100 g/ml e por porção, há porção, medida caseira, número de porções e rendimento válidos, ingredientes em ordem, alergênicos revisados, validade e identificação do produtor.
4. O MVP não cria alegações de saúde, não infere valores ausentes e não promete conformidade jurídica. Requisitos adicionais da categoria ou do produto devem bloquear a etiqueta até que sejam modelados e revisados.
5. A validação das fontes regulatórias foi registrada em 2026-12-02, antes da implementação. Alteração normativa exige novo ADR/versionamento do checklist.

## Consequências

- O produto pode ter uma ficha para trabalho interno mesmo enquanto `pronta=false`.
- A API de etiqueta retorna erro de negócio `ETIQUETA_NAO_PRONTA` com os bloqueios verificáveis.
- PDFs não incluem custo, margem ou preço interno.
- O checklist não substitui revisão regulatória do produtor; ele torna as lacunas explícitas.

## Fontes verificadas

- ANVISA, [Rotulagem nutricional](https://www.gov.br/anvisa/pt-br/assuntos/alimentos/rotulagem/rotulagem-nutricional), com RDC 429/2020, IN 75/2020 e materiais oficiais associados.
- ANVISA, [Perguntas e respostas sobre rotulagem de alergênicos](https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/alimentos/perguntas-e-respostas-arquivos/rotulagem-de-alergenicos.pdf), que referencia a consolidação na RDC 727/2022.
