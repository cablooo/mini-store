import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { Router } from 'express';
import { createCheckoutService, orderNumber } from '../../shared/checkout';
import { slugify } from '../../shared/pricing';
import { computeStats } from '../../shared/stats';
import type { CategoryId, ProductInput } from '../../shared/types';
import { config } from './config';
import type { DB } from './db';
import { AppError, errorHandler, parse, requireAdmin, signAdminToken } from './http';
import { createRepository, type Repository } from './repository';
import { checkoutSchema, loginSchema, orderFilterSchema, productQuerySchema, productSchema, statusSchema } from './schemas';

function storeRoutes(repo: Repository) {
  const r = Router();
  const checkout = createCheckoutService(repo.checkoutStore);

  r.get('/products', (req, res) => {
    const q = parse(productQuerySchema, req.query);
    res.json(repo.listProducts({ ...q, category: q.category as CategoryId | undefined }));
  });

  r.get('/products/:slug', (req, res) => {
    const product = repo.findProductBySlug(req.params.slug);
    if (!product || !product.active) throw new AppError(404, 'product_not_found');
    res.json(product);
  });

  r.post('/orders', (req, res) => {
    res.status(201).json(checkout.placeOrder(parse(checkoutSchema, req.body)));
  });

  // Order lookup for the confirmation page — requires the email used at checkout.
  r.get('/orders/:number', (req, res) => {
    const id = Number(String(req.params.number).replace(/^KLN-/i, '')) - 1000;
    const order = Number.isInteger(id) && id > 0 ? repo.findOrder(id) : undefined;
    const email = String(req.query.email ?? '').trim().toLowerCase();
    if (!order || order.customer.email.toLowerCase() !== email || orderNumber(order.id) !== req.params.number.toUpperCase()) {
      throw new AppError(404, 'order_not_found');
    }
    res.json(order);
  });

  return r;
}

function adminRoutes(repo: Repository) {
  const r = Router();
  const checkout = createCheckoutService(repo.checkoutStore);

  r.post('/login', (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    const admin = repo.findAdminByEmail(email);
    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) throw new AppError(401, 'invalid_credentials');
    res.json({ token: signAdminToken(admin.id), email: admin.email });
  });

  r.use(requireAdmin);

  r.get('/stats', (_req, res) => {
    res.json(computeStats(repo.listOrders(), repo.listProducts({}, true)));
  });

  r.get('/products', (_req, res) => {
    res.json(repo.listProducts({ sort: 'newest' }, true));
  });

  const toInput = (body: unknown) => {
    const input = parse(productSchema, body) as ProductInput;
    return { ...input, slug: input.slug || slugify(input.name) };
  };

  r.post('/products', (req, res) => {
    res.status(201).json(repo.saveProduct(toInput(req.body)));
  });

  r.put('/products/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!repo.findProduct(id)) throw new AppError(404, 'product_not_found');
    res.json(repo.saveProduct(toInput(req.body), id));
  });

  r.get('/orders', (req, res) => {
    res.json(repo.listOrders(parse(orderFilterSchema, req.query).status));
  });

  r.patch('/orders/:id', (req, res) => {
    res.json(checkout.updateStatus(Number(req.params.id), parse(statusSchema, req.body).status));
  });

  return r;
}

export function createApp(db: DB) {
  const repo = createRepository(db);
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api', storeRoutes(repo));
  app.use('/api/admin', adminRoutes(repo));
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Unknown API route.' });
  });

  if (fs.existsSync(config.clientDist)) {
    app.use(express.static(config.clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(config.clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
