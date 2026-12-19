AIONGO CONNECTED STORE

Upload every file in this folder to the ROOT of your GitHub repository, replacing older files with the same names.
Public store: https://kyeishadrack335-max.github.io/Aiongo/
Admin dashboard: https://kyeishadrack335-max.github.io/Aiongo/admin.html

Sign in to Admin using the email and password for the user created in Supabase Authentication. Do not put any secret/service_role key in the website.

SECURITY CHECK BEFORE USING:
Keep RLS enabled. products must have public SELECT limited to is_active = true and admin ALL limited to authenticated plus auth.uid() = your admin UUID in BOTH USING and WITH CHECK. Storage bucket product-images needs public SELECT, and admin-only INSERT, UPDATE and DELETE. For UPDATE on storage.objects, ensure BOTH USING and WITH CHECK contain bucket_id = 'product-images' AND auth.uid() = 'YOUR_ADMIN_UUID'. Never make write policies public. Disable public user sign-ups.

The public key in config.js is intended for browser use; RLS is what protects your data. Prices and stock can change; shoppers should confirm on Jumia.
