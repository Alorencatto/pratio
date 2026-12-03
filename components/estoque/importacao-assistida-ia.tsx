"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";

export interface PropostaImportacaoItem {
  nome: string;
  quantidadeEmbalagem: number | null;
  unidade: string | null;
  precoCentavos: number | null;
  categoria: string | null;
  confianca: number;
  selecionado: boolean;
  duplicataId: string | null;
  duplicataNome: string | null;
}

interface ImportacaoAssistidaIAProps {
  onConfirmar: (itens: PropostaImportacaoItem[]) => Promise<void> | void;
}

export function ImportacaoAssistidaIA({
  onConfirmar,
}: ImportacaoAssistidaIAProps) {
  const [texto, setTexto] = useState("");
  const [propostas, setPropostas] = useState<PropostaImportacaoItem[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function analisarLista() {
    setErro(null);
    setCarregando(true);
    try {
      const resposta = await fetch("/api/v1/ia/importar-insumos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const dados = (await resposta.json()) as {
        propostas?: PropostaImportacaoItem[];
        erro?: string;
      };
      if (!resposta.ok) {
        setErro(dados.erro || "Não foi possível analisar a lista.");
        return;
      }
      setPropostas(dados.propostas ?? []);
    } catch {
      setErro("Falha de comunicação. Você pode cadastrar os insumos manualmente.");
    } finally {
      setCarregando(false);
    }
  }

  function atualizarItem(
    indice: number,
    parcial: Partial<PropostaImportacaoItem>,
  ) {
    setPropostas((atual) =>
      atual.map((item, idx) => (idx === indice ? { ...item, ...parcial } : item)),
    );
  }

  async function confirmarSelecionados() {
    const selecionados = propostas.filter((item) => item.selecionado);
    if (selecionados.length === 0) return;
    setSalvando(true);
    try {
      await onConfirmar(selecionados);
      setPropostas([]);
      setTexto("");
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível gravar os insumos selecionados.",
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <Heading level={3}>Importação assistida por IA</Heading>
        <Text size="sm">
          Cole uma lista de compras ou tabela de preços. A IA extrai os itens
          para revisão; nada é gravado sem sua confirmação.
        </Text>

        <TextArea
          label="Lista de insumos e preços"
          value={texto}
          onChange={setTexto}
          placeholder="Ex.: 5kg peito de frango R$ 89,90&#10;500ml azeite extra virgem R$ 34,50"
          rows={4}
        />

        <HStack gap={2}>
          <Button
            label={carregando ? "Analisando..." : "Extrair itens"}
            variant="primary"
            isDisabled={carregando || texto.trim().length < 3}
            onClick={analisarLista}
          />
        </HStack>

        {erro ? (
          <Banner
            status="warning"
            title="IA indisponível no momento"
            description={erro}
            collapsible={false}
          />
        ) : null}

        {propostas.length > 0 ? (
          <VStack gap={3}>
            <Heading level={4}>Revisão antes de gravar</Heading>
            {propostas.map((item, indice) => (
              <Card key={`${item.nome}-${indice}`} padding={3}>
                <VStack gap={2}>
                  <HStack gap={3} align="center">
                    <Button
                      label={item.selecionado ? "Selecionado" : "Ignorado"}
                      variant={item.selecionado ? "primary" : "secondary"}
                      size="sm"
                      onClick={() =>
                        atualizarItem(indice, { selecionado: !item.selecionado })
                      }
                    />
                    <Text size="sm">
                      {item.duplicataNome
                        ? `Possível duplicata: ${item.duplicataNome}`
                        : `Confiança: ${Math.round(item.confianca * 100)}%`}
                    </Text>
                  </HStack>
                  <HStack gap={2}>
                    <TextInput
                      label="Nome"
                      value={item.nome}
                      onChange={(nome) => atualizarItem(indice, { nome })}
                    />
                    <TextInput
                      label="Unidade"
                      value={item.unidade ?? ""}
                      onChange={(unidade) =>
                        atualizarItem(indice, { unidade: unidade || null })
                      }
                    />
                  </HStack>
                </VStack>
              </Card>
            ))}
            <HStack gap={2}>
              <Button
                label={salvando ? "Gravando..." : "Confirmar selecionados"}
                variant="primary"
                isDisabled={
                  salvando || propostas.every((item) => !item.selecionado)
                }
                onClick={confirmarSelecionados}
              />
            </HStack>
          </VStack>
        ) : null}
      </VStack>
    </Card>
  );
}
