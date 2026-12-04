import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { getRecipe, saveRecipe } from '@/lib/queries/products';

async function getId(params) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(_req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    return NextResponse.json({ recipe: await getRecipe(db, id) });
  } catch (err) {
    return fail('GET recipe', err);
  }
}

export async function PUT(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const { items } = await req.json();
    if (!Array.isArray(items) || items.some((i) => !(Number(i.quantity_g) > 0))) {
      return NextResponse.json({ error: 'Every ingredient needs a quantity above 0' }, { status: 400 });
    }
    const count = await saveRecipe(db, id, items);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    return fail('PUT recipe', err);
  }
}