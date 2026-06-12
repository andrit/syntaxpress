/**
 * Startup environment validation.
 * Called from instrumentation.ts before the server accepts requests.
 * Throws clearly if a required variable is missing rather than failing
 * silently at the point of first use.
 */

type EnvVar = {
  key: string
  required: boolean
  description: string
}

const ENV_VARS: EnvVar[] = [
  // Shopify — storefront
  { key: 'SHOPIFY_STORE_DOMAIN',           required: true,  description: 'Shopify store domain (e.g. your-store.myshopify.com)' },
  { key: 'SHOPIFY_STOREFRONT_ACCESS_TOKEN',required: true,  description: 'Shopify Storefront API token' },
  // Shopify — admin (webhooks + publish)
  { key: 'SHOPIFY_ADMIN_ACCESS_TOKEN',     required: true,  description: 'Shopify Admin API token (for product publish + webhooks)' },
  { key: 'SHOPIFY_WEBHOOK_SECRET',         required: true,  description: 'Shopify webhook HMAC secret (for revalidation endpoint)' },
  { key: 'REVALIDATION_SECRET',            required: true,  description: 'Internal revalidation secret' },
  // Supabase — admin pipeline
  { key: 'NEXT_PUBLIC_SUPABASE_URL',       required: false, description: 'Supabase project URL (admin dashboard only — storefront works without it)' },
  { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',  required: false, description: 'Supabase anon key (admin dashboard only)' },
  { key: 'SUPABASE_SERVICE_ROLE_KEY',      required: false, description: 'Supabase service role key (server-side admin operations)' },
  // Site
  { key: 'NEXT_PUBLIC_SITE_URL',           required: true,  description: 'Public site URL (e.g. https://syntaxpress.com)' },
]

export function validateEnv(): void {
  const missing: string[] = []

  for (const { key, required, description } of ENV_VARS) {
    if (required && !process.env[key]) {
      missing.push(`  ${key} — ${description}`)
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.join('\n')}\n\nCopy .env.example to .env.local and fill in the values.`
    )
  }
}

export const env = {
  shopify: {
    storeDomain:            process.env.SHOPIFY_STORE_DOMAIN ?? '',
    storefrontAccessToken:  process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN ?? '',
    adminAccessToken:       process.env.SHOPIFY_ADMIN_ACCESS_TOKEN ?? '',
    webhookSecret:          process.env.SHOPIFY_WEBHOOK_SECRET ?? '',
  },
  revalidationSecret:       process.env.REVALIDATION_SECRET ?? '',
  supabase: {
    url:                    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    anonKey:                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
    serviceRoleKey:         process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
    isConfigured:           !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  },
  site: {
    url:                    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://syntaxpress.shop',
    name:                   process.env.NEXT_PUBLIC_SITE_NAME ?? 'SyntaxPress',
  },
} as const
