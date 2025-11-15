import { getProductDetail, listAllProducts, updateVariantPrice } from '../services/productService.js';

export async function getProducts(req, res) {
  try {
    const limit = Number(req.query.limit || 100);
    const products = await listAllProducts(limit);
    res.json({ products });
  } catch (err) {
    console.error('GET /api/products error:', err?.message, err?.stack);
    res.status(500).json({ error: err.message });
  }
}

export async function getProductById(req, res) {
  try {
    const { id } = req.params;
    const product = await getProductDetail(id);
    res.json({ product });
  } catch (err) {
    console.error(`GET /api/products/${req.params?.id} error:`, err?.message, err?.stack);
    res.status(500).json({ error: err.message });
  }
}

export async function putProductPrice(req, res) {
  try {
    const { id } = req.params; // product id
    const { variantId, newPrice } = req.body;
    if (!variantId || newPrice == null) {
      return res.status(400).json({ error: 'variantId and newPrice are required' });
    }
    const result = await updateVariantPrice(id, variantId, Number(newPrice));
    res.json(result);
  } catch (err) {
    console.error(`PUT /api/products/${req.params?.id}/price error:`, err?.message, err?.stack);
    res.status(500).json({ error: err.message });
  }
}


