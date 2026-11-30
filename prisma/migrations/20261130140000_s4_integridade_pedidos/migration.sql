-- RF-401/404: limites também protegidos no banco, além dos schemas e serviços.
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_valores_chk"
  CHECK ("quantidade" > 0 AND "precoUnitarioCentavos" >= 0 AND "custoUnitarioCentavos" >= 0 AND "totalCentavos" >= 0);

ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_valores_chk"
  CHECK ("subtotalCentavos" >= 0 AND "descontoCentavos" >= 0 AND "descontoCentavos" <= "subtotalCentavos"
    AND "taxaEntregaCentavos" >= 0 AND "totalCentavos" >= 0);

ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_valor_chk" CHECK ("valorCentavos" > 0);

CREATE INDEX "pedidos_tenantId_createdAt_idx" ON "pedidos"("tenantId", "createdAt");
