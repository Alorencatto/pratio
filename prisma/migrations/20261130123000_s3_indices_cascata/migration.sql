-- RF-214: índices para localizar receitas, sub-receitas e produtos impactados.
CREATE INDEX "receita_itens_tenantId_insumoId_idx" ON "receita_itens"("tenantId", "insumoId");
CREATE INDEX "receita_itens_tenantId_subReceitaId_idx" ON "receita_itens"("tenantId", "subReceitaId");
CREATE INDEX "produto_itens_tenantId_insumoId_idx" ON "produto_itens"("tenantId", "insumoId");
CREATE INDEX "produto_itens_tenantId_receitaId_idx" ON "produto_itens"("tenantId", "receitaId");
