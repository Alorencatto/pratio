import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import Image from "next/image"
import QRCode from "qrcode"

import { formatarReais } from "@/lib/domain/rotulos"

import { BotaoCopiarPix } from "./botao-copiar-pix"

interface Props {
  titulo?: string
  copiaECola: string
  valorCentavos: number
}

/** RF-311: QR e "copia e cola" do saldo do pedido, na confirmação e no acompanhamento. */
export async function PixDoPedido({ copiaECola, valorCentavos, titulo = "Pague com Pix" }: Props) {
  const qrCode = await QRCode.toDataURL(copiaECola, { width: 240, margin: 2, errorCorrectionLevel: "M" })
  return (
    <VStack gap={3}>
      <Heading level={3}>{titulo}</Heading>
      <Text>
        Escaneie o QR code ou use o Pix copia e cola no app do seu banco. O valor de {formatarReais(valorCentavos)} já
        vem preenchido. O pagamento será confirmado pelo negócio.
      </Text>
      <Image src={qrCode} alt={`QR code do Pix de ${formatarReais(valorCentavos)}`} width={240} height={240} unoptimized />
      <TextInput label="Pix copia e cola" value={copiaECola} isReadOnly />
      <BotaoCopiarPix codigo={copiaECola} />
    </VStack>
  )
}
