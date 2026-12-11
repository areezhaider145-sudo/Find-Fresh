FIND FRESH — COMPLETE STORE PACKAGE

Files to deploy together at the root of your Vercel site:
- index.html (storefront)
- admin.html and admin.js (admin dashboard)
- supabase-config.js (public Supabase URL and publishable key)

Included SQL files are migration/reference files; do not run them again if already applied.

Customer accounts, checkout, order tracking, admin orders/products/customers, and sales dashboard use the connected Supabase project. They require the existing database schema, RLS policies, admin_users membership, and RPC functions. Email/phone confirmation and SMS delivery depend on Supabase Auth provider settings.

Admin URL: /admin.html
WhatsApp: https://wa.me/923288069103

Security: Never put a Supabase service_role key in browser files. The included publishable key is intended for public browser use with RLS enabled.

This package is rebuilt and tested locally. It is not automatically published to the live Vercel domain.
