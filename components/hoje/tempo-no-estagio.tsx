"use client"

import { Text } from "@astryxdesign/core/Text"
import { useEffect, useState } from "react"

/**
 * Mostra "há X min" para tempo no estágio (Fase 3.6).
 */
export function TempoNoEstagio({ dataHora }: { dataHora: string }) {
  const [tempo, setTempo] = useState("")

  useEffect(() => {
    function atualizar() {
      const agora = new Date()
      const entrada = new Date(dataHora)
      const minutos = Math.floor((agora.getTime() - entrada.getTime()) / 60000)
      
      if (minutos < 1) setTempo("agora")
      else if (minutos === 1) setTempo("há 1 min")
      else if (minutos < 60) setTempo(`há ${minutos} min`)
      else {
        const horas = Math.floor(minutos / 60)
        setTempo(horas === 1 ? "há 1 hora" : `há ${horas} horas`)
      }
    }

    atualizar()
    const intervalo = setInterval(atualizar, 60000)
    return () => clearInterval(intervalo)
  }, [dataHora])

  return <Text color="secondary" size="sm">{tempo}</Text>
}
