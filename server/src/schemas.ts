import { z } from 'zod';
import { CATEGORIES, ORDER_STATUSES, PATTERNS, SHAPES } from '../../shared/types';

const categoryIds = CATEGORIES.map((c) => c.id) as [string, ...string[]];
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Expected a #rrggbb colour');

export const productQuerySchema = z.object({
  category: z.enum(categoryIds).optional(),
  q: z.string().trim().max(60).optional(),
  sort: z.enum(['featured', 'price-asc', 'price-desc', 'newest']).optional(),
});

export const checkoutSchema = z.object({
  items: z
    .array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(10) }))
    .min(1)
    .max(30),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email(),
    phone: z.string().trim().min(7).max(25),
  }),
  shipping: z.object({
    address: z.string().trim().min(4).max(120),
    city: z.string().trim().min(2).max(60),
    postalCode: z.string().trim().min(3).max(12),
  }),
  delivery: z.enum(['standard', 'express']),
  promoCode: z.string().trim().max(20).optional(),
  payment: z.object({
    brand: z.string().trim().min(2).max(20),
    last4: z.string().regex(/^\d{4}$/),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]*$/, 'Lowercase letters, numbers and dashes only')
    .max(60)
    .optional(),
  category: z.enum(categoryIds),
  description: z.string().trim().max(600).default(''),
  details: z.array(z.string().trim().min(1).max(80)).max(8).default([]),
  price: z.number().min(0).max(100000),
  compareAt: z.number().min(0).max(100000).nullable().default(null),
  stock: z.number().int().min(0).max(100000),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  art: z.object({
    shape: z.enum(SHAPES),
    pattern: z.enum(PATTERNS),
    glaze: hex,
    accent: hex,
    tint: hex,
    photo: z
      .string()
      .trim()
      .max(500)
      .regex(/^(https:\/\/\S+|[\w./-]+)$/, 'Use an https URL or a path like photos/mug.webp')
      .optional(),
  }),
});

export const statusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export const orderFilterSchema = z.object({ status: z.enum(ORDER_STATUSES).optional() });
