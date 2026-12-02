export const LIMITE_CSV = 250_000
export const CABECALHO_CSV = "nome;tipo;unidade;quantidade;preco;fator_correcao;fator_coccao;id;acao"

/** CSV com delimitador inferido pelo cabeçalho, aspas escapadas e campos multilinha. */
export function lerCsv(texto: string) {
  const csv = texto.replace(/^\uFEFF/, "")
  const separador = csv.split(/\r?\n/, 1)[0]?.includes(";") ? ";" : ","
  const registros: { linha: number; campos: string[] }[] = []
  let campos: string[] = []
  let campo = ""
  let estado: "livre" | "aspas" | "fechado" = "livre"
  let linha = 1
  let inicio = 1
  for (let i = 0; i <= csv.length; i++) {
    const c = csv[i] ?? "\n"
    if (estado === "aspas") {
      if (i === csv.length) throw new Error(`Aspas abertas na linha ${inicio}.`)
      if (c === '"' && csv[i + 1] === '"') { campo += c; i++ }
      else if (c === '"') estado = "fechado"
      else { campo += c; if (c === "\n") linha++ }
    } else if (c === separador || c === "\r" || c === "\n") {
      campos.push(campo.trim())
      campo = ""
      estado = "livre"
      if (c !== separador) {
        if (c === "\r" && csv[i + 1] === "\n") i++
        if (campos.some(Boolean)) registros.push({ linha: inicio, campos })
        campos = []
        inicio = ++linha
      }
    } else if (c === '"' && estado === "livre" && !campo) estado = "aspas"
    else if (estado === "fechado" || c === '"') throw new Error(`Aspas inválidas na linha ${linha}.`)
    else campo += c
  }
  return registros
}
