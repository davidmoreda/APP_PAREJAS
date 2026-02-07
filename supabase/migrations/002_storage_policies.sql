-- =====================================================
-- STORAGE POLICIES - Ejecutar DESPUÉS de crear el bucket 'couple-photos'
-- =====================================================

-- Ir a Storage > New bucket > Nombre: couple-photos > Private (sin public)
-- Luego ejecutar estas políticas:

-- INSERT policy: Usuarios autenticados pueden subir fotos a su carpeta de pareja
CREATE POLICY "Usuarios pueden subir fotos a su pareja"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'couple-photos' AND
  auth.role() = 'authenticated' AND
  (storage.foldername(name))[1] = (SELECT couple_id::text FROM public.profiles WHERE id = auth.uid())
);

-- SELECT policy: Usuarios pueden ver fotos de su pareja
CREATE POLICY "Usuarios pueden ver fotos de su pareja"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'couple-photos' AND
  auth.role() = 'authenticated' AND
  (storage.foldername(name))[1] = (SELECT couple_id::text FROM public.profiles WHERE id = auth.uid())
);

-- DELETE policy: Usuarios pueden eliminar fotos de su pareja
CREATE POLICY "Usuarios pueden eliminar fotos de su pareja"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'couple-photos' AND
  auth.role() = 'authenticated' AND
  (storage.foldername(name))[1] = (SELECT couple_id::text FROM public.profiles WHERE id = auth.uid())
);
