# ADR 0051 — Etiqueta colorida com a marca do negócio

Aprovada para o RF-211. O download individual oferece dois PDFs de 80 mm. A versão colorida usa a cor primária e o logo cadastrados pelo negócio, com tabela e avisos em preto sobre branco. A altura acompanha o conteúdo. Se o logo estiver indisponível, o cabeçalho usa o nome do negócio.

O endpoint existente aceita `?formato=colorida`. A chamada padrão continua térmica, assim como a geração em lote. Ambos os formatos individuais usam o mesmo checklist. A versão colorida lê o logo do armazenamento pela chave do tenant da sessão.
