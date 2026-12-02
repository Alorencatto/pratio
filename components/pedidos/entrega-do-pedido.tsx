"use client"

import { Selector } from "@astryxdesign/core/Selector"
import { Heading } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { formatarEnderecoResumo } from "@/lib/domain/cliente"

import type { EnderecoSalvo } from "./cliente-do-pedido"

export interface EnderecoDoPedido { logradouro: string; numero: string; bairro: string; cidade: string; uf: string }

interface Props {
  tipoEntrega: string
  janelaInicio: string
  janelaFim: string
  onJanela: (inicio: string, fim: string) => void
  endereco: EnderecoDoPedido
  onEndereco: (e: EnderecoDoPedido) => void
  enderecosSalvos: EnderecoSalvo[]
  observacoes: string
  onObservacoes: (v: string) => void
  erros: ErroDeCampo[]
}

/** Passo 4 do pedido: onde e quando entregar, e observações. Abaixo do trabalho principal. */
export function EntregaDoPedido(p: Props) {
  const e = p.endereco
  const campo = (nome: keyof EnderecoDoPedido) => ({
    id: idDoCampo(`enderecoEntrega.${nome}`),
    value: e[nome],
    onChange: (v: string) => p.onEndereco({ ...e, [nome]: v }),
    status: statusDoCampo(p.erros, `enderecoEntrega.${nome}`),
    autoComplete: "off",
  })
  return (
    <>
      <Heading level={2}>4. {p.tipoEntrega === "ENTREGA" ? "Entrega e observações" : "Observações"}</Heading>
      {p.tipoEntrega === "ENTREGA" ? (
        <>
          {p.enderecosSalvos.length ? (
            <Selector
              label="Usar endereço salvo do cliente"
              isOptional
              value=""
              onChange={(id) => {
                const s = p.enderecosSalvos.find((x) => x.id === id)
                if (s) p.onEndereco({ logradouro: s.logradouro, numero: s.numero ?? "", bairro: s.bairro, cidade: s.cidade, uf: s.uf })
              }}
              options={p.enderecosSalvos.map((s) => ({ value: s.id, label: `${s.apelido ? `${s.apelido}: ` : ""}${formatarEnderecoResumo(s)}` }))}
            />
          ) : null}
          <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-4">
            <TextInput label="Rua" {...campo("logradouro")} />
            <TextInput label="Número" isOptional {...campo("numero")} />
            <TextInput label="Bairro" {...campo("bairro")} />
            <TextInput label="Cidade" {...campo("cidade")} />
          </section>
          <section className="pratio-linha-de-campos">
            <TextInput label="UF" {...campo("uf")} />
            <TextInput id={idDoCampo("janelaInicio")} label="Janela: início" isOptional description="HH:MM, ex.: 11:00" value={p.janelaInicio} onChange={(v) => p.onJanela(v, p.janelaFim)} status={statusDoCampo(p.erros, "janelaInicio")} />
            <TextInput id={idDoCampo("janelaFim")} label="Janela: fim" isOptional description="HH:MM, ex.: 12:00" value={p.janelaFim} onChange={(v) => p.onJanela(p.janelaInicio, v)} status={statusDoCampo(p.erros, "janelaFim")} />
          </section>
        </>
      ) : null}
      <TextArea
        id={idDoCampo("observacoes")}
        label="Observações"
        isOptional
        description="Até 500 caracteres."
        value={p.observacoes}
        onChange={p.onObservacoes}
        maxLength={500}
        status={statusDoCampo(p.erros, "observacoes")}
      />
    </>
  )
}
