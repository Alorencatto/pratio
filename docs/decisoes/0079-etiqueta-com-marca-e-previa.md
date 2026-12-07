# ADR 0079 — Etiqueta com marca e pré-visualização

RF-211 · [#160](https://github.com/Alorencatto/pratio/issues/160) · [#163](https://github.com/Alorencatto/pratio/issues/163)

Substitui o padrão da ADR 0051. O PDF de 80 mm usa logo e cor do negócio quando há logo cadastrado, inclusive no cardápio. O cabeçalho usa o nome do negócio se o logo estiver ausente ou ilegível. A falha de leitura retorna um aviso no painel e no download do cardápio. A opção térmica existente usa o mesmo layout em preto, sem logo, até a confirmação de impressora e papel.

A prévia renderiza a primeira página do PDF pelo mesmo fluxo do download e informa a quantidade selecionada. A fabricação começa em hoje no fuso do negócio. A validade soma os dias cadastrados à fabricação. A etiqueta de um lote de produção usa sua validade registrada e o código do lote. O cardápio continua exibindo o prazo em dias, pois a data de entrega não determina a fabricação.

A referência visual da #163 orienta o logo centralizado, o nome do produto em destaque e a tabela nutricional em preto sobre branco.
