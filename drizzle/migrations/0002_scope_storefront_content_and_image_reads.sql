-- Only the singleton storefront configuration is public; its contact fields
-- are the business contact details intentionally displayed by the shop.
ALTER POLICY "content public read" ON public.site_content
  TO anon, authenticated
  USING (id = 1);

-- The bucket stays private. Only verified administrators can read objects
-- or mint the signed image URLs that are published on storefront records.
DROP POLICY "store images public read" ON storage.objects;
CREATE POLICY "store images admin read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'store-images' AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
