"use client";

import { useState, type ChangeEvent } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";

export interface MacrosPropostaOCR {
  energiaKcal: number | null;
  carboidratosG: number | null;
  proteinasG: number | null;
  gordurasTotaisG: number | null;
  sodioMg: number | null;
}

interface OcrRotuloInsumoProps {
  onAplicarProposta: (macros: MacrosPropostaOCR) => void;
}

function formatarNumeroOuVazio(valor: number | null): string {
  return valor === null ? "" : String(valor);
}

function lerNumeroOuNulo(texto: string): number | null {
  const limpo = texto.trim();
  if (!limpo) return null;
  const numero = Number(limpo.replace(",", "."));
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

export function OcrRotuloInsumo({ onAplicarProposta }: OcrRotuloInsumoProps) {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [proposta, setProposta] = useState<MacrosPropostaOCR | null>(null);

  async function aoSelecionarArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;

    setErro(null);
    setCarregando(true);
    try {
      const formData = new FormData();
      formData.append("imagem", arquivo);

      const resposta = await fetch("/api/v1/ia/ocr-rotulo", {
        method: "POST",
        body: formData,
      });

      const dados = (await resposta.json()) as {
        proposta?: { por100g: MacrosPropostaOCR };
        erro?: string;
      };

      if (!resposta.ok || !dados.proposta) {
        setErro(
          dados.erro ||
            "Não foi possível ler o rótulo. Preencha os campos manualmente.",
        );
        return;
      }

      setProposta(dados.proposta.por100g);
    } catch {
      setErro("Falha ao enviar a imagem. Preencha os valores manualmente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Card padding={3}>
      <VStack gap={3}>
        <Heading level={4}>Leitura de rótulo nutricional (OCR)</Heading>
        <Text size="sm">
          Envie uma foto nítida da tabela nutricional (JPEG, PNG ou WebP, até 5
          MB). Campos ausentes permanecem desconhecidos.
        </Text>

        {/* eslint-disable-next-line react/forbid-elements -- upload nativo de imagem para OCR */}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Foto do rótulo nutricional"
          disabled={carregando}
          onChange={aoSelecionarArquivo}
        />

        {erro ? (
          <Banner
            status="warning"
            title="Leitura indisponível"
            description={erro}
            collapsible={false}
          />
        ) : null}

        {proposta ? (
          <VStack gap={3}>
            <Banner
              status="info"
              title="Valores estimados por OCR"
              description="Revise todos os números antes de aplicar ao insumo. Campos vazios indicam valor desconhecido."
              collapsible={false}
            />
            <HStack gap={2}>
              <TextInput
                label="Energia (kcal / 100g)"
                value={formatarNumeroOuVazio(proposta.energiaKcal)}
                onChange={(v) =>
                  setProposta({ ...proposta, energiaKcal: lerNumeroOuNulo(v) })
                }
              />
              <TextInput
                label="Carboidratos (g / 100g)"
                value={formatarNumeroOuVazio(proposta.carboidratosG)}
                onChange={(v) =>
                  setProposta({
                    ...proposta,
                    carboidratosG: lerNumeroOuNulo(v),
                  })
                }
              />
              <TextInput
                label="Proteínas (g / 100g)"
                value={formatarNumeroOuVazio(proposta.proteinasG)}
                onChange={(v) =>
                  setProposta({ ...proposta, proteinasG: lerNumeroOuNulo(v) })
                }
              />
            </HStack>
            <HStack gap={2}>
              <TextInput
                label="Gorduras totais (g / 100g)"
                value={formatarNumeroOuVazio(proposta.gordurasTotaisG)}
                onChange={(v) =>
                  setProposta({
                    ...proposta,
                    gordurasTotaisG: lerNumeroOuNulo(v),
                  })
                }
              />
              <TextInput
                label="Sódio (mg / 100g)"
                value={formatarNumeroOuVazio(proposta.sodioMg)}
                onChange={(v) =>
                  setProposta({ ...proposta, sodioMg: lerNumeroOuNulo(v) })
                }
              />
            </HStack>
            <HStack gap={2}>
              <Button
                label="Aplicar valores revisados"
                variant="primary"
                onClick={() => {
                  onAplicarProposta(proposta);
                  setProposta(null);
                }}
              />
              <Button
                label="Descartar"
                variant="secondary"
                onClick={() => setProposta(null)}
              />
            </HStack>
          </VStack>
        ) : null}
      </VStack>
    </Card>
  );
}
