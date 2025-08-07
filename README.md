# Shopify Wishlist Proxy - Vercel Deployment

## Quick Setup

### 1. Install Vercel CLI
```bash
npm i -g vercel
```

### 2. Deploy to Vercel
```bash
cd vercel-wishlist-proxy
vercel --prod
```

### 3. Set Environment Variables in Vercel Dashboard
- `SHOPIFY_STORE=zerobloat`  
- `SHOPIFY_ADMIN_TOKEN=shpat_your_token_here`

### 4. Test Your Endpoint
Your function will be available at: `https://your-project.vercel.app/api/wishlist-sync`

## Local Development
```bash
npm run dev
```

Function runs at: `http://localhost:3000/api/wishlist-sync`

## Environment Variables Needed
- **SHOPIFY_STORE**: Your store name (without .myshopify.com)
- **SHOPIFY_ADMIN_TOKEN**: Private app token from Shopify Admin

## Usage
POST to `/api/wishlist-sync` with:
```json
{
  "customerId": "gid://shopify/Customer/123",
  "productIds": ["gid://shopify/Product/456", "gid://shopify/Product/789"],
  "action": "sync_wishlist"
}
```