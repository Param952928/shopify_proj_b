import { Router } from 'express';
import { getProductById, getProducts, putProductPrice } from '../controllers/productsController.js';

const router = Router();

router.get('/', getProducts);
router.get('/:id', getProductById);
router.put('/:id/price', putProductPrice);

export default router;
