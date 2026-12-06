# ADR 0051 — Etiqueta colorida com a marca do negócio

Aprovada para o RF-211. O download individual oferece PDFs de 80 mm: colorida com marca, preto e branco e térmica (legado).

**Atualização (ADR 0079, #163):** com logo cadastrado, o formato **padrão** passa a ser a etiqueta colorida com marca (também no lote do cardápio). Sem logo, o padrão continua térmico com o nome do negócio. A opção P&B usa o mesmo layout com faixa cinza. A altura acompanha o conteúdo. Se o logo estiver indisponível, o cabeçalho usa o nome do negócio e um aviso.

O endpoint aceita `?formato=colorida|termica|pb`. Sem `formato`, resolve pelo `formatoPadraoDaEtiqueta(temLogo)`. Ambos os formatos usam o mesmo checklist. A versão com marca lê o logo do armazenamento pela chave do tenant da sessão.
