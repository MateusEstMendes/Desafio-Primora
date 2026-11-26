-- Migration incremental de segurança RLS (preserva tabelas e registros existentes)

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_clientes_owner_id ON clientes(owner_id);

-- Garante RLS ativo em todas as tabelas expostas no schema public
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cliente_historico_saude ENABLE ROW LEVEL SECURITY;
ALTER TABLE cliente_eventos ENABLE ROW LEVEL SECURITY;

-- Remove privilégios amplos padrão e restaura apenas o mínimo necessário para authenticated
REVOKE ALL ON TABLE tenants, clientes, cliente_historico_saude, cliente_eventos FROM anon, authenticated;
GRANT SELECT ON TABLE tenants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE clientes, cliente_historico_saude, cliente_eventos TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE cliente_historico_saude_id_seq TO authenticated;

-- Remove políticas públicas antigas (se existirem) e recria políticas com (select auth.uid())
DROP POLICY IF EXISTS "Permitir leitura pública de tenants" ON tenants;
DROP POLICY IF EXISTS "Permitir inserção de tenants" ON tenants;
DROP POLICY IF EXISTS "Permitir atualização de tenants" ON tenants;
DROP POLICY IF EXISTS "Tenants: leitura autenticada" ON tenants;

DROP POLICY IF EXISTS "Permitir leitura pública de clientes" ON clientes;
DROP POLICY IF EXISTS "Permitir inserção de clientes" ON clientes;
DROP POLICY IF EXISTS "Permitir atualização de clientes" ON clientes;
DROP POLICY IF EXISTS "Permitir exclusão de clientes" ON clientes;
DROP POLICY IF EXISTS "Clientes: leitura autenticada do proprietário ou seed" ON clientes;
DROP POLICY IF EXISTS "Clientes: inserção autenticada pelo proprietário" ON clientes;
DROP POLICY IF EXISTS "Clientes: atualização autenticada pelo proprietário" ON clientes;
DROP POLICY IF EXISTS "Clientes: exclusão autenticada pelo proprietário" ON clientes;

DROP POLICY IF EXISTS "Permitir leitura pública de historico" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Permitir inserção de historico" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Permitir atualização de historico" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Permitir exclusão de historico" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Histórico: leitura autenticada vinculada ao cliente" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Histórico: inserção autenticada vinculada ao cliente" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Histórico: atualização autenticada vinculada ao cliente" ON cliente_historico_saude;
DROP POLICY IF EXISTS "Histórico: exclusão autenticada vinculada ao cliente" ON cliente_historico_saude;

DROP POLICY IF EXISTS "Permitir leitura pública de eventos" ON cliente_eventos;
DROP POLICY IF EXISTS "Permitir inserção de eventos" ON cliente_eventos;
DROP POLICY IF EXISTS "Permitir atualização de eventos" ON cliente_eventos;
DROP POLICY IF EXISTS "Permitir exclusão de eventos" ON cliente_eventos;
DROP POLICY IF EXISTS "Eventos: leitura autenticada vinculada ao cliente" ON cliente_eventos;
DROP POLICY IF EXISTS "Eventos: inserção autenticada vinculada ao cliente" ON cliente_eventos;
DROP POLICY IF EXISTS "Eventos: atualização autenticada vinculada ao cliente" ON cliente_eventos;
DROP POLICY IF EXISTS "Eventos: exclusão autenticada vinculada ao cliente" ON cliente_eventos;

CREATE POLICY "Tenants: leitura autenticada"
ON tenants FOR SELECT TO authenticated
USING ((select auth.uid()) IS NOT NULL);

CREATE POLICY "Clientes: leitura autenticada do proprietário ou seed"
ON clientes FOR SELECT TO authenticated
USING ((select auth.uid()) IS NOT NULL AND (owner_id = (select auth.uid()) OR owner_id IS NULL));

CREATE POLICY "Clientes: inserção autenticada pelo proprietário"
ON clientes FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) IS NOT NULL AND owner_id = (select auth.uid()));

CREATE POLICY "Clientes: atualização autenticada pelo proprietário"
ON clientes FOR UPDATE TO authenticated
USING ((select auth.uid()) IS NOT NULL AND owner_id = (select auth.uid()))
WITH CHECK ((select auth.uid()) IS NOT NULL AND owner_id = (select auth.uid()));

CREATE POLICY "Clientes: exclusão autenticada pelo proprietário"
ON clientes FOR DELETE TO authenticated
USING ((select auth.uid()) IS NOT NULL AND owner_id = (select auth.uid()));

CREATE POLICY "Histórico: leitura autenticada vinculada ao cliente"
ON cliente_historico_saude FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND (c.owner_id = (select auth.uid()) OR c.owner_id IS NULL)
  )
);

CREATE POLICY "Histórico: inserção autenticada vinculada ao cliente"
ON cliente_historico_saude FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
);

CREATE POLICY "Histórico: atualização autenticada vinculada ao cliente"
ON cliente_historico_saude FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
);

CREATE POLICY "Histórico: exclusão autenticada vinculada ao cliente"
ON cliente_historico_saude FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
);

CREATE POLICY "Eventos: leitura autenticada vinculada ao cliente"
ON cliente_eventos FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND (c.owner_id = (select auth.uid()) OR c.owner_id IS NULL)
  )
);

CREATE POLICY "Eventos: inserção autenticada vinculada ao cliente"
ON cliente_eventos FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
);

CREATE POLICY "Eventos: atualização autenticada vinculada ao cliente"
ON cliente_eventos FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
);

CREATE POLICY "Eventos: exclusão autenticada vinculada ao cliente"
ON cliente_eventos FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM clientes c
    WHERE c.id = cliente_id
      AND (select auth.uid()) IS NOT NULL
      AND c.owner_id = (select auth.uid())
  )
);
