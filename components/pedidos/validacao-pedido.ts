import type { ErroDeCampo } from "@/components/comuns/erros-de-campo"

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

export interface DadosDoPedidoParaValidar {
  temCliente: boolean
  quantidadeDeItens: number
  tipoEntrega: string
  dataEntrega: string
  janelaInicio: string
  janelaFim: string
  endereco: { logradouro: string; bairro: string; cidade: string; uf: string }
  tipoDesconto: "VALOR" | "PERCENTUAL"
  valorDesconto: number
  descontoMotivo: string
  observacoes: string
}

/** Validação no envio, espelhando `esquemaCriarPedido`, com texto de correção em pt-BR (ADR 0038). */
export function validarPedido(d: DadosDoPedidoParaValidar): ErroDeCampo[] {
  const erros: ErroDeCampo[] = []
  if (!d.temCliente) erros.push({ campo: "clienteId", mensagem: "Escolha um cliente na busca ou cadastre um novo." })
  if (!d.quantidadeDeItens) erros.push({ campo: "itens", mensagem: "Adicione pelo menos um produto ao pedido." })
  if (!d.dataEntrega) erros.push({ campo: "dataEntrega", mensagem: "Escolha a data de entrega." })
  if (d.tipoEntrega === "ENTREGA") {
    if (d.janelaInicio.trim() && !HORA.test(d.janelaInicio.trim()))
      erros.push({ campo: "janelaInicio", mensagem: "Escreva o início da janela como HH:MM, por exemplo 11:00." })
    if (d.janelaFim.trim() && !HORA.test(d.janelaFim.trim()))
      erros.push({ campo: "janelaFim", mensagem: "Escreva o fim da janela como HH:MM, por exemplo 12:00." })
    else if (HORA.test(d.janelaInicio.trim()) && HORA.test(d.janelaFim.trim()) && d.janelaInicio.trim() >= d.janelaFim.trim())
      erros.push({ campo: "janelaFim", mensagem: "Coloque o fim da janela depois do início." })
    if (d.endereco.logradouro.trim().length < 2) erros.push({ campo: "enderecoEntrega.logradouro", mensagem: "Informe a rua do endereço de entrega." })
    if (d.endereco.bairro.trim().length < 2) erros.push({ campo: "enderecoEntrega.bairro", mensagem: "Informe o bairro do endereço de entrega." })
    if (d.endereco.cidade.trim().length < 2) erros.push({ campo: "enderecoEntrega.cidade", mensagem: "Informe a cidade do endereço de entrega." })
    if (d.endereco.uf.trim().length !== 2) erros.push({ campo: "enderecoEntrega.uf", mensagem: "Informe a UF com 2 letras, por exemplo SP." })
  }
  if (d.tipoDesconto === "PERCENTUAL" && d.valorDesconto > 100) erros.push({ campo: "desconto", mensagem: "Use um desconto de no máximo 100%." })
  if (d.valorDesconto > 0 && d.descontoMotivo.trim().length < 3)
    erros.push({ campo: "descontoMotivo", mensagem: "Escreva o motivo do desconto, com pelo menos 3 letras." })
  if (d.observacoes.length > 500) erros.push({ campo: "observacoes", mensagem: "Encurte as observações para até 500 caracteres." })
  return erros
}

/** Texto em pt-BR para os campos do 422 do servidor. */
export function traduzirCampoDoPedido(campo: string): string | undefined {
  const fixos: Record<string, string> = {
    clienteId: "Escolha um cliente na busca ou cadastre um novo.",
    itens: "Deixe entre 1 e 60 produtos no pedido.",
    dataEntrega: "Escolha uma data de entrega válida.",
    janelaInicio: "Escreva o início da janela como HH:MM.",
    janelaFim: "Escreva o fim da janela como HH:MM, depois do início.",
    enderecoEntrega: "Informe o endereço de entrega.",
    taxaEntregaCentavos: "Informe a taxa de entrega em reais; retirada não tem taxa.",
    desconto: "Revise o desconto: valor a partir de zero ou percentual até 100%.",
    descontoMotivo: "Escreva o motivo do desconto, com 3 a 200 caracteres.",
    observacoes: "Encurte as observações para até 500 caracteres.",
  }
  if (fixos[campo]) return fixos[campo]
  if (campo.startsWith("enderecoEntrega.")) return "Revise este campo do endereço de entrega."
  if (/^itens\.\d+\.quantidade$/.test(campo)) return "Use uma quantidade inteira de 1 a 999."
  if (campo.startsWith("itens.")) return "Revise este produto do pedido."
  return undefined
}
