/**
 * Tamanho de página padrão das listas CRUD do backoffice (ADR 0050).
 * Valores maiores escondem a paginação em tenants pequenos; não use 50 em telas novas.
 */
export const LIMITE_PADRAO_LISTA = 15

/** Quadro do dia: cabe a produção sem paginar coluna por coluna. A lista usa o limite padrão. */
export const LIMITE_QUADRO_PEDIDOS = 100
