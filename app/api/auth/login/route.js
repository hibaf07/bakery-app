import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { COOKIE, MAX_AGE, HOME, createToken } from '@/lib/session';

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    if (!username?.trim() || !password) {
      return NextResponse.json({ error: 'Enter username and password' }, { status: 400 });
    }
    const { rows } = await db.query(
      `SELECT emp_id, name, role, password_hash FROM employee
       WHERE username = $1 AND active`,
      [username.trim().toLowerCase()]
    );
    const emp = rows[0];
    if (!emp?.password_hash || !(await bcrypt.compare(password, emp.password_hash))) {
      return NextResponse.json({ error: 'Wrong username or password' }, { status: 401 });
    }
    const res = NextResponse.json({ home: HOME[emp.role] });
    res.cookies.set(COOKIE, createToken({ id: emp.emp_id, name: emp.name, role: emp.role }), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: MAX_AGE,
    });
    return res;
  } catch (err) {
    return fail('POST /api/auth/login', err);
  }
}
