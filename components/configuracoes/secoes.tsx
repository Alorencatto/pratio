"use client"

import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Switch } from "@astryxdesign/core/Switch"
import { Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { Controller, type Control } from "react-hook-form"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { CampoTexto } from "@/components/comuns/campo-texto"
import { UploadDeLogo } from "@/components/configuracoes/upload-de-logo"
import { TIPOS_DE_OPERACAO } from "@/lib/config/tipos-operacao"
import type { TipoOperacao } from "@/lib/generated/prisma/enums"
import type { DadosFormularioConfiguracao, DadosModulos } from "@/lib/schemas/negocio"

export type Valores = DadosFormularioConfiguracao

interface SecaoProps {
  control: Control<Valores>
  podeEditar: boolean
}

/** Dados do negócio: nome, endereço e tipo são somente leitura aqui (mudam só no onboarding). */
export function SecaoNegocio({
  control,
  podeEditar,
  nome,
  slug,
  tipo,
}: SecaoProps & { nome: string; slug: string; tipo: TipoOperacao }) {
  return (
    <VStack gap={5}>
      <TextInput label="Nome do negócio" value={nome} onChange={() => undefined} isReadOnly />
      <TextInput label="Identificador do negócio" value={slug} onChange={() => undefined} isReadOnly />
      <TextInput label="Tipo de operação" value={TIPOS_DE_OPERACAO[tipo].rotulo} onChange={() => undefined} isReadOnly />
      <Controller
        control={control}
        name="descricao"
        render={({ field, fieldState }) => (
          <TextArea
            label="Sobre o negócio"
            description="Aparece nas configurações e materiais do negócio."
            value={field.value}
            onChange={field.onChange}
            maxLength={300}
            isDisabled={!podeEditar}
            status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Texto inválido." } : undefined}
          />
        )}
      />
      <CampoTexto control={control} name="documento" label="CPF ou CNPJ do produtor" />
      <CampoTexto control={control} name="email" label="E-mail de contato" type="email" />
      <CampoTexto control={control} name="telefone" label="Telefone" type="tel" placeholder="(11) 3333-4444" />
      <CampoTexto
        control={control}
        name="whatsapp"
        label="WhatsApp"
        type="tel"
        placeholder="(11) 99999-0001"
        description="Usado no compartilhamento e nas mensagens aos clientes."
      />
    </VStack>
  )
}

export function SecaoMarca({ control, podeEditar, nomeDoNegocio, logoUrl }: SecaoProps & { nomeDoNegocio: string; logoUrl: string | null }) {
  return (
    <VStack gap={5}>
      <UploadDeLogo nomeDoNegocio={nomeDoNegocio} logoUrl={logoUrl} podeEditar={podeEditar} />
      <CampoTexto
        control={control}
        name="corPrimaria"
        label="Cor da marca"
        description="Usada em botões, destaques e etiquetas. Precisa aparecer bem sobre o fundo branco, como #16A34A."
      />
      <Controller
        control={control}
        name="politicasComerciais"
        render={({ field, fieldState }) => (
          <TextArea
            label="Políticas comerciais"
            description="Políticas internas do negócio, como prazo para cancelamento, retirada e conservação."
            value={field.value}
            onChange={field.onChange}
            maxLength={2000}
            isDisabled={!podeEditar}
            status={fieldState.error ? { type: "error", message: fieldState.error.message } : undefined}
          />
        )}
      />
    </VStack>
  )
}

export function SecaoLinguagem({ control, podeEditar }: SecaoProps) {
  return (
    <VStack gap={5}>
      <Text type="supporting" color="secondary">A linguagem aparece nas ações principais do painel. Termos internos e status não são alterados.</Text>
      {([
        ["cardapio", "Cardápio"],
        ["produto", "Produto"],
        ["pedido", "Pedido"],
      ] as const).map(([chave, titulo]) => (
        <VStack key={chave} gap={3}>
          <Text weight="semibold">{titulo}</Text>
          <CampoTexto control={control} name={`termos.${chave}.singular`} label="Singular" isDisabled={!podeEditar} />
          <CampoTexto control={control} name={`termos.${chave}.plural`} label="Plural" isDisabled={!podeEditar} />
        </VStack>
      ))}
    </VStack>
  )
}

export function SecaoPagamento({ control, podeEditar }: SecaoProps) {
  return (
    <VStack gap={5}>
      <CampoTexto control={control} name="sinalPadraoPercentual" label="Sinal padrão para encomendas (%)" description="Informe de 0 a 100. Use 0 para dispensar sinal." isDisabled={!podeEditar} />
      <CampoTexto
        control={control}
        name="chavePix"
        label="Chave Pix"
        description="Mostrada ao cliente na confirmação do pedido. Pode ser CPF, CNPJ, e-mail, telefone com DDD ou chave aleatória."
        isDisabled={!podeEditar}
      />
      <Text type="supporting" color="secondary">
        Para o cliente pagar pelo QR code ou pelo Pix copia e cola, sem digitar a chave nem o valor, informe também o
        nome e a cidade do recebedor. O pagamento continua sendo confirmado por você.
      </Text>
      <CampoTexto
        control={control}
        name="pixNomeRecebedor"
        label="Nome do recebedor"
        description="Aparece no app do banco do cliente ao pagar. Até 25 letras e números, sem acentos."
        isDisabled={!podeEditar}
      />
      <CampoTexto
        control={control}
        name="pixCidadeRecebedor"
        label="Cidade do recebedor"
        description="Até 15 letras e números, sem acentos."
        isDisabled={!podeEditar}
      />
    </VStack>
  )
}

export function SecaoEntrega({ control, podeEditar }: SecaoProps) {
  return (
    <VStack gap={5}>
      <Controller
        control={control}
        name="aceitaRetirada"
        render={({ field, fieldState }) => (
          <Switch
            label="Aceitar retirada no local"
            value={field.value}
            onChange={field.onChange}
            isDisabled={!podeEditar}
            status={fieldState.error ? { type: "error", message: fieldState.error.message } : undefined}
          />
        )}
      />
      <Controller
        control={control}
        name="aceitaEntrega"
        render={({ field }) => (
          <Switch label="Fazer entregas" value={field.value} onChange={field.onChange} isDisabled={!podeEditar} />
        )}
      />
      <Controller
        control={control}
        name="taxaEntregaPadraoCentavos"
        render={({ field, fieldState }) => (
          <CampoMoeda
            label="Taxa de entrega padrão"
            value={field.value}
            onChange={field.onChange}
            status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Valor inválido." } : undefined}
          />
        )}
      />
      <Controller
        control={control}
        name="pedidoMinimoCentavos"
        render={({ field, fieldState }) => (
          <CampoMoeda
            label="Pedido mínimo"
            value={field.value}
            onChange={field.onChange}
            status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Valor inválido." } : undefined}
          />
        )}
      />
      <Controller
        control={control}
        name="antecedenciaMinimaHoras"
        render={({ field, fieldState }) => (
          <NumberInput
            label="Antecedência mínima"
            description="Quanto tempo antes o cliente precisa fazer o pedido."
            value={field.value}
            onChange={field.onChange}
            units="horas"
            min={0}
            max={720}
            isIntegerOnly
            isDisabled={!podeEditar}
            status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Valor inválido." } : undefined}
          />
        )}
      />
      <CampoTexto
        control={control}
        name="horarioCorte"
        label="Horário de corte"
        placeholder="18:00"
        description="Pedidos depois deste horário entram no dia seguinte."
      />
    </VStack>
  )
}

const MODULOS_ROTULOS: { chave: keyof DadosModulos; rotulo: string; descricao: string }[] = [
  { chave: "NUTRICAO", rotulo: "Nutrição", descricao: "Macros, etiqueta nutricional e metas do cliente." },
  { chave: "ENTREGAS", rotulo: "Entregas", descricao: "Zonas, taxas, agenda e entregador." },
  { chave: "ASSINATURAS", rotulo: "Assinaturas", descricao: "Pedidos recorrentes, como plano semanal." },
  { chave: "ESTOQUE", rotulo: "Estoque", descricao: "Saldo, estoque mínimo e movimentações de insumos." },
  { chave: "FINANCEIRO", rotulo: "Financeiro", descricao: "Lançamentos, margem e relatórios." },
]

export function SecaoModulos({ control, podeEditar }: SecaoProps) {
  return (
    <VStack gap={5}>
      <Text type="supporting" color="secondary">
        Os módulos do seu tipo de operação já vêm ligados. Desligar um módulo esconde a tela, sem apagar dados.
      </Text>
      {MODULOS_ROTULOS.map((m) => (
        <Controller
          key={m.chave}
          control={control}
          name={`modulos.${m.chave}`}
          render={({ field }) => (
            <Switch
              label={m.rotulo}
              description={m.descricao}
              value={field.value}
              onChange={field.onChange}
              isDisabled={!podeEditar}
            />
          )}
        />
      ))}
    </VStack>
  )
}

export function SecaoEtiquetas({ control, podeEditar }: SecaoProps) {
  return (
    <Controller
      name="mostrarPagamentoNaEtiqueta"
      control={control}
      render={({ field }) => (
        <Switch
          label="Mostrar pagamento na etiqueta do pedido"
          value={field.value ?? true}
          onChange={field.onChange}
          isDisabled={!podeEditar}
        />
      )}
    />
  )
}
