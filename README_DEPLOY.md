# NexSupply Deployment Guide

This guide covers deploying NexSupply to Vercel and setting up environment variables.

## Prerequisites

- Vercel account (free tier is fine)
- Supabase project
- Google Gemini API key
- Lemon Squeezy checkout URL (optional, for Get Full Report button)

## Local Build Check

Before deploying, verify the build works locally:

```bash
npm run build
```

If the build succeeds, you're ready to deploy.

## Environment Variables

### Important: NEXT_PUBLIC Prefix

In Next.js, environment variables prefixed with `NEXT_PUBLIC_` are exposed to the browser. Only use this prefix for values that are safe to be public.

**Never** use `NEXT_PUBLIC_` for:
- Service role keys
- API keys used on the server
- Database passwords
- Any sensitive credentials

### Required Environment Variables

#### Public Variables (NEXT_PUBLIC_*)

These are safe to expose in the browser:

- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anonymous key (safe for public use)
- `NEXT_PUBLIC_SITE_URL` - Your production site URL (e.g., `https://yourdomain.com`)
- `NEXT_PUBLIC_LEMON_CHECKOUT_URL` - Lemon Squeezy checkout URL (optional, for Get Full Report button)

#### Server-Only Variables

These are only used in Server Actions and never exposed to the browser:

- `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key (keep secret!)
- `GEMINI_API_KEY` - Your Google Gemini API key (keep secret!)
- `GEMINI_MODEL` - Gemini model name (optional, defaults to `gemini-2.5-flash`)

### Setting Environment Variables in Vercel

1. Go to your Vercel project dashboard
2. Click **Settings** → **Environment Variables**
3. Add each variable:
   - **Key**: Variable name (e.g., `NEXT_PUBLIC_SUPABASE_URL`)
   - **Value**: The actual value
   - **Environment**: Select which environments to apply (Production, Preview, Development)
4. Click **Save**

**Important**: After adding or updating environment variables, you need to redeploy your application for changes to take effect.

### Environment Variables Quick Reference

```env
# Public (safe for browser)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
NEXT_PUBLIC_LEMON_CHECKOUT_URL=https://your-store.lemonsqueezy.com/checkout/...

# Server-only (keep secret)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
```

## Deployment Steps

1. **Push your code to GitHub/GitLab/Bitbucket**

2. **Connect to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New Project"
   - Import your repository
   - Vercel will auto-detect Next.js settings

3. **Configure Environment Variables**:
   - In project settings, add all environment variables listed above
   - Make sure to set the correct environment (Production/Preview/Development)

4. **Deploy**:
   - Click "Deploy"
   - Wait for build to complete
   - Your site will be live!

## Post-Deployment Checklist

- [ ] Site loads without errors
- [ ] Image upload to Supabase Storage works
- [ ] AI analysis completes successfully
- [ ] Results display correctly
- [ ] Get Full Report button works (if configured)
- [ ] Open Graph preview looks correct on social media
- [ ] SEO metadata is correct (check page source)

## Troubleshooting

### Build Fails

- Check that all environment variables are set
- Verify `npm run build` works locally
- Check Vercel build logs for specific errors

### Environment Variables Not Working

- Make sure you redeployed after adding variables
- Verify variable names match exactly (case-sensitive)
- Check that server-only variables don't have `NEXT_PUBLIC_` prefix
- Verify public variables DO have `NEXT_PUBLIC_` prefix if used in client components

### Images Not Uploading

- Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set
- Check Supabase Storage bucket permissions
- Verify RLS policies allow anonymous uploads

### AI Analysis Fails

- Verify `GEMINI_API_KEY` is set correctly
- Check API key has proper permissions
- Verify `SUPABASE_SERVICE_ROLE_KEY` is set for DB writes

## Additional Resources

- [Vercel Environment Variables Guide](https://vercel.com/kb/guide/how-to-add-vercel-environment-variables)
- [Next.js Environment Variables](https://nextjs.org/docs/pages/guides/environment-variables)
- [Supabase Documentation](https://supabase.com/docs)
- [Google Gemini API](https://ai.google.dev/)

