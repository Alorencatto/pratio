import { describe, expect, it } from "vitest"
import {
  obterCursorAnterior,
  registrarCursorDaPagina,
  resetarConsulta,
} from "@/lib/domain/paginacao"

describe("máquina de cursores", () => {
  it("inicia na primeira página sem cursor anterior", () => {
    const cursores = resetarConsulta()

    expect(cursores).toEqual({ 1: null })
    expect(obterCursorAnterior(cursores, 1)).toBeNull()
  })

  it("avança usando o próximo cursor da página atual", () => {
    const cursores = registrarCursorDaPagina(resetarConsulta(), 2, "cursor-pagina-1")

    expect(cursores[2]).toBe("cursor-pagina-1")
  })

  it("permite retornar à página anterior pelo cursor registrado", () => {
    const cursores = registrarCursorDaPagina(resetarConsulta(), 2, "cursor-pagina-1")

    expect(obterCursorAnterior(cursores, 2)).toBeNull()
    expect(obterCursorAnterior(cursores, 3)).toBe("cursor-pagina-1")
  })

  it("descarta cursores quando a consulta é reiniciada após mudar filtros", () => {
    const cursores = registrarCursorDaPagina(resetarConsulta(), 2, "cursor-antigo")

    expect(resetarConsulta(cursores)).toEqual({ 1: null })
  })

  it("protege contra cursor inexistente sem fabricar offset", () => {
    expect(obterCursorAnterior(resetarConsulta(), 3)).toBeUndefined()
  })
})
