import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { updateIngredient, restockIngredient } from '@/lib/queries/inventory';

async function getId(params) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Edit threshold / supplier
export async function PUT(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const b = await req.json();
    const reorder = Number(b.reorder_level);
    if (!(reorder >= 0)) return NextResponse.json({ error: 'Invalid reorder level' }, { status: 400 });
    const row = await updateIngredient(db, id, {
      reorder_level: reorder, supplier_id: b.supplier_id ? Number(b.supplier_id) : null,
    });
    if (!row) return NextResponse.json({ error: 'Ingredient not found' }, { status: 404 });
    return NextResponse.json({ ingredient: row });
  } catch (err) {
    return fail('PUT /api/inventory/[id]', err);
  }
}

// Restock
export async function PATCH(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const { quantity } = await req.json();
    const qty = Number(quantity);
    if (!(qty > 0)) return NextResponse.json({ error: 'Quantity must be above 0' }, { status: 400 });
    const row = await restockIngredient(db, id, qty);
    if (!row) return NextResponse.json({ error: 'Ingredient not found' }, { status: 404 });
    return NextResponse.json({ ingredient: row });
  } catch (err) {
    return fail('PATCH /api/inventory/[id]', err);
  }
}