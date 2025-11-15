import { shopifyGraphQL } from '../config/shopify.js';
import { PriceHistory } from '../models/PriceHistory.js';

const PRODUCT_LIST_QUERY = `#graphql
  query ListProducts($first: Int!, $cursor: String) {
    products(first: $first, after: $cursor, sortKey: TITLE) {
      edges {
        cursor
        node {
          id
          title
          featuredImage { url }
          variants(first: 1) {
            edges { node { id price } }
          }
        }
      }
      pageInfo { hasNextPage }
    }
  }
`;

const PRODUCT_DETAIL_QUERY = `#graphql
  query ProductDetail($id: ID!) {
    product(id: $id) {
      id
      title
      description
      featuredImage { url }
      images(first: 10) { edges { node { url } } }
      variants(first: 25) {
        edges { node { id title price sku } }
      }
    }
  }
`;

const VARIANT_UPDATE_MUTATION = `#graphql
  mutation UpdateVariantPrice($input: ProductVariantInput!) {
    productVariantUpdate(input: $input) {
      productVariant { id price }
      userErrors { field message }
    }
  }
`;

export async function listAllProducts(limit = 50) {
  const items = [];
  let cursor = null;
  let remaining = limit;
  while (remaining > 0) {
    const pageSize = Math.min(remaining, 50);
    const data = await shopifyGraphQL(PRODUCT_LIST_QUERY, { first: pageSize, cursor });
    const edges = data.products.edges;
    for (const e of edges) {
      const variant = e.node.variants?.edges?.[0]?.node;
      items.push({
        id: e.node.id,
        title: e.node.title,
        image: e.node.featuredImage?.url || null,
        variantId: variant?.id || null,
        price: variant ? Number(variant.price) : null,
      });
      cursor = e.cursor;
      remaining--;
      if (remaining <= 0) break;
    }
    if (!data.products.pageInfo.hasNextPage) break;
  }
  return items;
}

export async function getProductDetail(productId) {
  const data = await shopifyGraphQL(PRODUCT_DETAIL_QUERY, { id: productId });
  const product = data.product;
  // Choose first variant as editable target for simplicity
  const firstVariant = product.variants?.edges?.[0]?.node;

  // Load price history for all variants
  const variantEdges = product.variants?.edges || [];
  const variantIds = variantEdges.map((e) => e.node.id);
  const historyDocs = variantIds.length
    ? await PriceHistory.find({ productId, variantId: { $in: variantIds } })
    : [];
  const historyMap = new Map(historyDocs.map((d) => [d.variantId, d.history.slice(-5).reverse()]));

  const variants = variantEdges.map((e) => ({
    id: e.node.id,
    title: e.node.title,
    price: Number(e.node.price),
    sku: e.node.sku || null,
    history: historyMap.get(e.node.id) || [],
  }));

  return {
    id: product.id,
    title: product.title,
    description: product.description,
    images: [product.featuredImage?.url, ...(product.images?.edges?.map(e => e.node.url) || [])].filter(Boolean),
    variants,
    primaryVariantId: firstVariant?.id || null,
    currentPrice: firstVariant ? Number(firstVariant.price) : null,
    history: historyMap.get(firstVariant?.id || '') || [],
  };
}

export async function updateVariantPrice(productId, variantId, newPrice) {
  // 1️⃣ Fetch current price (same as before)
  const variantQuery = `#graphql
    query GetVariant($id: ID!) {
      productVariant(id: $id) {
        id
        price
      }
    }
  `;
  const detail = await shopifyGraphQL(variantQuery, { id: variantId });
  const current = Number(detail.productVariant.price);

  if (current === Number(newPrice)) {
    return { updated: false, price: current };
  }

  // 2️⃣ Use bulk update mutation instead
  const bulkUpdateMutation = `#graphql
    mutation UpdateVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) {
        productVariants {
          id
          price
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const variables = {
    productId,
    variants: [
      {
        id: variantId,
        price: newPrice.toString()
      }
    ]
  };

  const data = await shopifyGraphQL(bulkUpdateMutation, variables);

  const errors = data.productVariantsBulkUpdate?.userErrors;
  if (errors?.length) {
    throw new Error(errors.map(e => e.message).join("; "));
  }

  // 3️⃣ Save history, as before
  const doc = await PriceHistory.findOneAndUpdate(
    { productId, variantId },
    {
      $push: {
        history: {
          price: current,
          changedAt: new Date()
        }
      }
    },
    { upsert: true, new: true }
  );

  if (doc.history.length > 5) {
    doc.history = doc.history.slice(-5);
    await doc.save();
  }

  return {
    updated: true,
    price: Number(newPrice)
  };
}


