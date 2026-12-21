"use client"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export default function ErroDeCompras({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="compras-monitor p-4">
      <Alert variant="destructive">
        <AlertTitle>Não foi possível abrir Compras</AlertTitle>
        <AlertDescription>Tente de novo. Os custos dos insumos não foram alterados.</AlertDescription>
      </Alert>
      <Button className="mt-3" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  )
}
