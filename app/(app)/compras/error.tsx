"use client"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export default function ErroDeCompras({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="compras-monitor flex flex-col gap-3 p-4 md:p-6">
      <Alert variant="destructive">
        <AlertTitle>Não foi possível abrir Compras</AlertTitle>
        <AlertDescription>Tente de novo. Os custos dos insumos não foram alterados.</AlertDescription>
      </Alert>
      <Button className="self-start" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  )
}
