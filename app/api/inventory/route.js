import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { listIngredients, createIngredient } from '@/lib/queries/inventory';

export async function GET() {
  try {
    return NextResponse.json({ ingredients: await listIngredients(db) });
  } catch (err) {
    return fail('GET /api/inventory', err);
  }
}

export async function POST(req) {
  try {
    const b = await req.json();
    const stock = Number(b.stock_qty), reorder = Number(b.reorder_level);
    if (!b.name?.trim() || !b.unit || !(stock >= 0) || !(reorder >= 0)) {
      return NextResponse.json({ error: 'Name, unit, stock and reorder level are required' }, { status: 400 });
    }
    const ingredient = await createIngredient(db, {
      name: b.name, unit: b.unit, stock_qty: stock, reorder_level: reorder,
      supplier_id: b.supplier_id ? Number(b.supplier_id) : null,
    });
    return NextResponse.json({ ingredient }, { status: 201 });
  } catch (err) {
    if (err.code === '23505') return NextResponse.json({ error: 'Ingredient already exists' }, { status: 409 });
    return fail('POST /api/inventory', err);
  }
}