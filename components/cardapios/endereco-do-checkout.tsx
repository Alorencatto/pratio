import { Heading } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

export function EnderecoDoCheckout({
  logradouro, setLogradouro, numero, setNumero, complemento, setComplemento, bairro, setBairro, cidade, setCidade, uf, setUf, cep, setCep,
}: {
  logradouro: string
  setLogradouro: (valor: string) => void
  numero: string
  setNumero: (valor: string) => void
  complemento: string
  setComplemento: (valor: string) => void
  bairro: string
  setBairro: (valor: string) => void
  cidade: string
  setCidade: (valor: string) => void
  uf: string
  setUf: (valor: string) => void
  cep: string
  setCep: (valor: string) => void
}) {
  return (
    <VStack gap={3}>
      <Heading level={2}>Endereço de entrega</Heading>
      <TextInput label="Rua/Avenida" value={logradouro} onChange={setLogradouro} isRequired autoComplete="address-line1" />
      <TextInput label="Número" value={numero} onChange={setNumero} />
      <TextInput label="Complemento (opcional)" value={complemento} onChange={setComplemento} autoComplete="address-line2" description="Apto, bloco, casa, etc" />
      <TextInput label="Bairro" value={bairro} onChange={setBairro} isRequired />
      <TextInput label="Cidade" value={cidade} onChange={setCidade} isRequired autoComplete="address-level2" />
      <TextInput label="UF" value={uf} onChange={setUf} isRequired autoComplete="address-level1" description="Sigla do estado (SP, RJ, etc)" />
      <TextInput label="CEP" value={cep} onChange={setCep} autoComplete="postal-code" description="Somente números" />
    </VStack>
  )
}
