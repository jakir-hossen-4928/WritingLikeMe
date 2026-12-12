# ADR 0015 — Platform inference metering

Use D1 as the real-time reservation source for the two supported provider adapters. Preserve missing token metadata as null. Count unresolved Worker reservations conservatively and display estimates separately from Cloudflare Worker analytics. Restrict models to the reviewed existing catalog. Keep Cloudflare GraphQL optional and server-side and keep subscriptions and account-wide charges out of estimation.
