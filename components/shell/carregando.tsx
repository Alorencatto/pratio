import { Center } from "@astryxdesign/core/Center"
import { Spinner } from "@astryxdesign/core/Spinner"

export function Carregando() {
  return (
    <Center axis="both" minHeight="100dvh">
      <Spinner label="Carregando" size="lg" />
    </Center>
  )
}
