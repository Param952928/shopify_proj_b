import axios from 'axios';
import { config } from './env.js';

export async function shopifyGraphQL(query, variables = {}) {
  console.log('config.storeDomain', config.storeDomain)
  console.log('config.adminToken', config.adminToken)

  if (!config.storeDomain || !config.adminToken) {
    throw new Error('Shopify store domain or admin token missing.');
  }
  const url = `https://${config.storeDomain}/admin/api/${config.apiVersion}/graphql.json`;
  try {
    const resp = await axios.post(
      url,
      { query, variables },
      {
        headers: {
          'X-Shopify-Access-Token': config.adminToken,
          'Content-Type': 'application/json',
        },
      }
    );

    if (resp.data.errors) {
      const message = resp.data.errors.map((e) => e.message).join('; ');
      throw new Error(`Shopify GraphQL error: ${message}`);
    }
    return resp.data.data;
  } catch (err) {
    if (err.response) {
      const { status, data } = err.response;
      const body = typeof data === 'string' ? data : JSON.stringify(data);
      throw new Error(`Shopify request failed (${status}): ${body}`);
    }
    throw err;
  }
}
