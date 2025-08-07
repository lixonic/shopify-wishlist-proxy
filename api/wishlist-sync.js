// Vercel Serverless Function for Shopify Wishlist Sync
export default async function handler(req, res) {
  // Enable CORS for your Shopify store
  res.setHeader('Access-Control-Allow-Origin', 'https://zerobloat.myshopify.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { productIds, customerId, action } = req.body;
    
    // Validate request
    if (action !== 'sync_wishlist' || !Array.isArray(productIds) || !customerId) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Invalid request parameters' 
      });
    }

    // Environment variables (set in Vercel dashboard)
    const SHOPIFY_STORE = process.env.SHOPIFY_STORE;
    const SHOPIFY_ADMIN_TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;

    if (!SHOPIFY_STORE || !SHOPIFY_ADMIN_TOKEN) {
      console.error('Missing environment variables');
      return res.status(500).json({
        status: 'error',
        message: 'Server configuration error'
      });
    }

    // Prepare Admin API GraphQL mutation
    const adminQuery = `
      mutation customerUpdate($input: CustomerInput!) {
        customerUpdate(input: $input) {
          customer {
            id
            metafields(first: 5, namespace: "wishlist") {
              edges {
                node {
                  namespace
                  key
                  value
                }
              }
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const variables = {
      input: {
        id: customerId,
        metafields: [
          {
            namespace: "wishlist",
            key: "products",
            value: JSON.stringify(productIds),
            type: "list.product_reference"
          },
          {
            namespace: "wishlist", 
            key: "updated_at",
            value: new Date().toISOString(),
            type: "date_time"
          }
        ]
      }
    };

    console.log('Syncing wishlist for customer:', customerId, 'Products:', productIds.length);

    // Call Shopify Admin API
    const shopifyResponse = await fetch(`https://${SHOPIFY_STORE}.myshopify.com/admin/api/2024-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': SHOPIFY_ADMIN_TOKEN
      },
      body: JSON.stringify({
        query: adminQuery,
        variables
      })
    });

    if (!shopifyResponse.ok) {
      throw new Error(`Shopify API error: ${shopifyResponse.status}`);
    }

    const result = await shopifyResponse.json();

    // Check for GraphQL errors
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      return res.status(400).json({
        status: 'error',
        message: result.errors[0].message
      });
    }

    // Check for user errors
    if (result.data?.customerUpdate?.userErrors?.length > 0) {
      const userError = result.data.customerUpdate.userErrors[0];
      console.error('Customer update error:', userError);
      return res.status(400).json({
        status: 'error',
        message: userError.message
      });
    }

    console.log('Wishlist sync successful');

    // Success response
    return res.status(200).json({
      status: 'success',
      message: 'Wishlist synced to customer metafields',
      productCount: productIds.length,
      customerId: customerId
    });

  } catch (error) {
    console.error('Wishlist sync error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}