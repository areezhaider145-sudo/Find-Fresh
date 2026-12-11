FIND FRESH — CUSTOMER ACCOUNTS + ORDER TRACKING + CRUD ADMIN

Files
- index.html: original storefront and embedded product/brand images, with customer registration, sign-in, checkout, and order tracking.
- admin.html / admin.js: admin dashboard for products, orders, customers, and sales.
- supabase-config.js: public Supabase project URL and publishable key.
- find_fresh_admin_crud_migration.sql: admin CRUD policies (already applied).
- find_fresh_customer_accounts_migration.sql: customer username and authenticated checkout support (already applied).

Customer flow
1. Customers use CREATE ACCOUNT / SIGN IN to register with Gmail/email or mobile number and choose a username/password.
2. Customers must be signed in before checkout. Their username/contact details can be prefilled; delivery address and city are required.
3. SEE YOUR ORDER opens the signed-in customer's order history. Status and payment status refresh from Supabase. Orders are tied to the authenticated account, so signing in on another device retrieves the same orders.
4. Phone registration uses Supabase SMS verification when phone confirmation is enabled.

IMPORTANT SUPABASE AUTH SETTINGS
- In Supabase Dashboard > Authentication > Providers, enable Email.
- To allow mobile-number accounts, enable Phone and configure an SMS provider in Supabase. The site includes the SMS code verification step; SMS delivery cannot work until the provider is configured.
- In Authentication > URL Configuration, set the production website URL as the Site URL and add the production URL to Redirect URLs. Email confirmation links use the current website origin.
- Email sign-up may require the customer to confirm their email before signing in, depending on the Email provider confirmation setting.

Deployment
Upload ALL files in this folder to the root of the existing Vercel project, replacing the old files. Do not upload only index.html: admin.html, admin.js, and supabase-config.js must remain beside it. The storefront is / and the admin panel is /admin.html.

Security
- The browser contains only the Supabase publishable key. Never add a service_role or secret key to these files.
- Customer order history is restricted by Supabase Row Level Security to the signed-in customer's own account. Admin access is checked against public.admin_users.
