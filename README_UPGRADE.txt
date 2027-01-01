AKBAR ALI HOME DECOR — MULTIPLE PRODUCT PHOTOS

FEATURES
- Up to 4 photos per product.
- Admin can upload up to 4 photos when creating a product.
- Admin can add more photos later in Manage Products, up to 4 total.
- Storefront displays a main photo and clickable thumbnails.
- Images are stored in your existing Supabase Storage bucket: product-images.
- Existing products, categories, logo, config, and site features are retained.

ONE-TIME DATABASE/POLICY STEP
1. Supabase Dashboard → SQL Editor → New Query.
2. Open SUPABASE_UPGRADE.sql from this folder and copy all its contents.
3. Paste it into SQL Editor and click Run.
4. Refresh the website and sign in using the admin account.
5. Add photos from Add Product or Manage Products.

IMPORTANT
- This SQL is designed to match the product_images table created earlier (UUID id and display_order).
- It replaces the earlier unrestricted upload policy with admin-only upload/update/delete policies. It assumes public.is_admin() exists and correctly identifies your admin account.
- Never put a Supabase service_role/secret key in config.js. Keep only the public publishable/anon key there.
- A product can have 4 photos total: products.image_url is the first/main photo and product_images stores up to 3 more.
