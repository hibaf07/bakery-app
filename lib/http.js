import { NextResponse } from 'next/server';

export function fail(label, err, status = 500) {
  console.error(label, err);
  const msg = process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong';
  return NextResponse.json({ error: msg }, { status });
}