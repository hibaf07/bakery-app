# Bakery Ordering and Inventory System

A web-based Online Transaction Processing (OLTP) system for home-based and small custom bakeries, built for the CS 341 Database Systems course project.

Many small bakeries still keep orders, payments and stock in a notes app or chat history. This system replaces that with a single linked database. It records customers, custom orders (with design notes, scheduled date and pickup or delivery), advance and balance payments, products and recipes, ingredient stock and suppliers. Business rules such as the one-week notice and the 50% advance are enforced in the database with triggers and stored procedures, and stock is tracked against reorder levels so shortages are noticed early.

## Users

- **Owner / Manager:** manages customers, orders, payments, products, recipes, stock and suppliers
- **Kitchen helper:** views the day's orders and design notes, updates order status and stock
- **Rider:** views delivery orders and addresses, marks orders delivered

## Tech Stack

- **Frontend and backend:** Next.js (React, App Router, route handlers)
- **Database:** PostgreSQL (PL/pgSQL triggers, stored procedures and views)
- **Connectivity:** `pg` library with raw SQL (no ORM)

## Team

- Hiba Faisal (30615)
- Sakina Fatima (30508)

## Setup

1. Install Node.js (LTS) and PostgreSQL.
2. Create a database named `bakery`.
3. Run the scripts in the `db/` folder, in this order: `schema.sql`, `logic.sql`, `seed.sql`.
4. Copy `.env.example` to `.env.local` and fill in your PostgreSQL password.
5. Install dependencies and start the app:

   ```bash
   npm install
   npm run dev
   ```

6. Open http://localhost:3000 in your browser.
