-- AKBAR ALI HOME: upgrade for category thumbnails and product photo galleries.
-- Compatible with the product_images table already created in your SQL Editor.
-- Does not delete existing products, categories, or images.

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS image_url text;

-- The earlier setup created product_images with UUID id and display_order.
-- Keep that structure and ensure the ordering column exists.
ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_product_images_product_id
  ON public.product_images(product_id);

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view product gallery images" ON public.product_images;
DROP POLICY IF EXISTS "Admins can add product gallery images" ON public.product_images;
DROP POLICY IF EXISTS "Admins can delete product gallery images" ON public.product_images;
DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
CREATE POLICY "Public can view product gallery images"
  ON public.product_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add product gallery images"
  ON public.product_images FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete product gallery images"
  ON public.product_images FOR DELETE TO authenticated USING (public.is_admin());

-- Use the product-images bucket you already created.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 6291456,
        ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 6291456,
  allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp'];

-- Replace the earlier unrestricted authenticated-upload policy with admin-only rules.
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT TO public USING (bucket_id = 'product-images');
CREATE POLICY "Admins can upload product images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
CREATE POLICY "Admins can update product images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
CREATE POLICY "Admins can delete product images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());

-- Category thumbnails use the same bucket. Only admins can manage them.
DROP POLICY IF EXISTS "Admins can upload category images" ON storage.objects;
CREATE POLICY "Admins can upload category images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
