DROP POLICY IF EXISTS "Admin le arquivos emergencia" ON storage.objects;
DROP POLICY IF EXISTS "Admin gerencia arquivos emergencia" ON storage.objects;

CREATE POLICY "emergencia leitura da propria empresa"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'emergencia'
  AND (
    (
      name LIKE 'os/%'
      AND EXISTS (
        SELECT 1 FROM public.lancamentos l
        WHERE l.id::text = split_part(name, '/', 2)
          AND public.can_access_org(l.organization_id)
      )
    )
    OR (
      (name LIKE 'fotos/%' OR name LIKE 'comprovantes/%')
      AND EXISTS (
        SELECT 1 FROM public.chamados_emergencia c
        WHERE (c.foto_url = name OR c.comprovante_url = name)
          AND public.can_access_org(c.organization_id)
      )
    )
  )
);