import { Router } from 'express';
import { getProductBySlug, listCategories, listProducts } from '../services/catalogService.js';

export const productsRouter = Router();

productsRouter.get('/categories', async (_req, res, next) => {
  try {
    const result = await listCategories();
    res.json({ categories: result.data, source: result.source });
  } catch (err) {
    next(err);
  }
});

productsRouter.get('/products', async (req, res, next) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const featured = req.query.featured === 'true';
    const reel = req.query.reel === 'true';
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;

    const result = await listProducts({ category, featured, reel, query });
    res.json({ products: result.data, count: result.data.length, source: result.source });
  } catch (err) {
    next(err);
  }
});

productsRouter.get('/products/:slug', async (req, res, next) => {
  try {
    const result = await getProductBySlug(req.params.slug);
    if (!result.data) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product: result.data, source: result.source });
  } catch (err) {
    next(err);
  }
});
