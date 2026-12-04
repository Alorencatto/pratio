# ADR 0052 — Importação de insumo por foto

RF-108 e RF-1101. A tela Insumos oferece as abas CSV, Lista de texto e Foto do rótulo. Donos e gerentes de negócios com o módulo de nutrição informam o nome e enviam uma foto. O cadastro e seus nutrientes são gravados na mesma transação.

A leitura reaproveita o serviço de OCR e o limite de IA do negócio. Nutrientes ilegíveis permanecem desconhecidos. A importação exige algum valor legível com base de massa ou volume. A embalagem usa o conteúdo líquido quando identificado na mesma base da tabela, com padrão de 100 g ou 100 ml. O preço inicial é zero e a importação não cria histórico de compra ou preço. Os valores importados têm observação de estimativa para revisão no cadastro.
