import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { listProducts, createProduct } from '@/lib/queries/products';

export async function GET() {
  try {
    return NextResponse.json({ products: await listProducts(db) });
  } catch (err) {
    return fail('GET /api/products', err);
  }
}

export async function POST(req) {
  try {
    const b = await req.json();
    const price = Number(b.base_price);
    if (!b.name?.trim() || !b.category || !Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: 'Name, category and a valid price are required' }, { status: 400 });
    }
    const product = await createProduct(db, { name: b.name, category: b.category, base_price: price });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (err.code === '23505') return NextResponse.json({ error: 'Product already exists' }, { status: 409 });
    return fail('POST /api/products', err);
  }
}