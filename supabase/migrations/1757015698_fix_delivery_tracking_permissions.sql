-- Migration: fix_delivery_tracking_permissions
-- Created at: 1757015698

-- Habilitar RLS na tabela mimo_delivery_tracking (se não estiver)
ALTER TABLE mimo_delivery_tracking ENABLE ROW LEVEL SECURITY;

-- Remover políticas existentes (se houver)
DROP POLICY IF EXISTS "Allow public read access to delivery tracking" ON mimo_delivery_tracking;
DROP POLICY IF EXISTS "Allow public write access to delivery tracking" ON mimo_delivery_tracking;

-- Criar políticas públicas para permitir acesso total
CREATE POLICY "Allow public read access to delivery tracking"
ON mimo_delivery_tracking FOR SELECT
USING (true);

CREATE POLICY "Allow public write access to delivery tracking" 
ON mimo_delivery_tracking FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow public update access to delivery tracking"
ON mimo_delivery_tracking FOR UPDATE
USING (true);

CREATE POLICY "Allow public delete access to delivery tracking"
ON mimo_delivery_tracking FOR DELETE
USING (true);;