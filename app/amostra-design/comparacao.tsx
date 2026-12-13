"use client"

import { useState } from "react"

export function Comparacao() {
  const [escuro, setEscuro] = useState(false)
  const destino = escuro ? "#escuro" : ""

  return (
    <>
      <label>
        Modo <select value={escuro ? "dark" : "light"} onChange={(evento) => setEscuro(evento.target.value === "dark")}>
          <option value="light">Claro</option>
          <option value="dark">Escuro</option>
        </select>
      </label>
      <section className="amostra-comparacao" aria-label="Comparação dos sistemas">
        <section>
          <h2>Astryx</h2>
          <iframe title="Hoje e Produção em Astryx" src={`/amostra-design/astryx${destino}`} />
        </section>
        <section>
          <h2>shadcn/ui</h2>
          <iframe title="Hoje e Produção em shadcn/ui" src={`/amostra-design/shadcn${destino}`} />
        </section>
      </section>
    </>
  )
}
