import { describe, expect, it } from "vitest"

import { estadoDeFormulario } from "./formulario"

describe("estadoDeFormulario", () => {
  const mapa = { nome: "identidade", quantidade: "composicao", preco: "resumo" }

  it("abre a aba secundária que contém o erro", () => {
    expect(estadoDeFormulario({ erros: { quantidade: "Informe a quantidade." }, mapaDeCampoParaAba: mapa, abaAtiva: "identidade" })).toMatchObject({
      abaParaAbrir: "composicao",
      abasComErro: ["composicao"],
    })
  })

  it("mantém a prioridade determinística quando há erros em várias abas", () => {
    expect(estadoDeFormulario({ erros: { preco: "Informe o preço.", nome: "Informe o nome." }, mapaDeCampoParaAba: mapa, abaAtiva: "identidade" }).abaParaAbrir).toBe("resumo")
  })

  it("mantém a aba ativa quando não há erro mapeado", () => {
    expect(estadoDeFormulario({ erros: {}, mapaDeCampoParaAba: mapa, abaAtiva: "composicao" })).toMatchObject({ abaParaAbrir: "composicao", abasComErro: [], mensagens: [] })
  })
})
