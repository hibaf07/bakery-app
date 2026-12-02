-- ============================================================
-- TEST QUERIES for the Bakery database. Run AFTER schema, seed, procedures.
-- Run section by section in pgAdmin (select the section, press F5).
-- Tests that SHOULD fail are wrapped so they print a NOTICE instead of stopping.
-- ============================================================

-- ===== 1. CREATE (INSERT) =====
-- 1.1 New customer + two phone numbers
INSERT INTO customer (first_name,last_name,email,address)
VALUES ('Zara','Noor','zara@example.com','House 7, North Nazimabad, Karachi');
INSERT INTO customer_phone (customer_id,phone)
SELECT customer_id, p FROM customer, (VALUES ('0300-5550001'),('0301-5550002')) v(p)
WHERE email='zara@example.com';

-- 1.2 New product, supplier, ingredient, recipe
INSERT INTO product (name,category,price) VALUES ('Brownie Box (box of 6)','Dessert',1400);
INSERT INTO supplier (name,email,address,phone) VALUES ('Cocoa Traders','cocoa@example.com','Empress Market, Karachi','021-4444444');
INSERT INTO ingredient (name,unit,stock_qty,reorder_level,supplier_id)
VALUES ('Cocoa powder','kg',3,2,(SELECT supplier_id FROM supplier WHERE name='Cocoa Traders'));
INSERT INTO recipe (product_id,ingredient_id,qty_required)
VALUES ((SELECT product_id FROM product WHERE name LIKE 'Brownie%'),
        (SELECT ingredient_id FROM ingredient WHERE name='Cocoa powder'), 0.2);

-- 1.3 New employee
INSERT INTO employee (name,role,address,phone) VALUES ('Sana Iqbal','kitchen helper','Karachi','0302-3334444');

-- 1.4 Place an order (UC1) for the new customer, using the procedure for items
INSERT INTO orders (scheduled_date,order_type,delivery_address,design_notes,customer_id,emp_id)
VALUES (CURRENT_DATE+9,'delivery','House 7, North Nazimabad, Karachi',
        'Chocolate, 1 lb, blue ombre, name "Zayan"',
        (SELECT customer_id FROM customer WHERE email='zara@example.com'),
        (SELECT emp_id FROM employee WHERE role='owner'));
DO $$ DECLARE v INT; BEGIN SELECT MAX(order_id) INTO v FROM orders;
  CALL add_order_item(v, 1, 1);   -- 1 lb cake
  CALL add_order_item(v, 3, 2);   -- 2 cupcake boxes
END $$;

-- ===== 2. READ (SELECT) =====
SELECT * FROM customer ORDER BY customer_id;
-- customer with all phones
SELECT c.customer_id, c.first_name, c.last_name, string_agg(p.phone, ', ') AS phones
FROM customer c LEFT JOIN customer_phone p USING (customer_id) GROUP BY c.customer_id ORDER BY 1;
-- customer order history (repeat customers)
SELECT o.order_id, o.order_date, o.scheduled_date, o.status
FROM orders o WHERE customer_id = 1 ORDER BY o.scheduled_date DESC;
-- full order detail with items
SELECT o.order_id, c.first_name, pr.name AS product, oi.quantity, oi.unit_price, oi.quantity*oi.unit_price AS line_total
FROM orders o JOIN customer c USING (customer_id)
JOIN order_item oi USING (order_id) JOIN product pr USING (product_id)
ORDER BY o.order_id, oi.item_no;
-- views
SELECT * FROM order_summary ORDER BY order_id;
SELECT * FROM low_stock;
-- helper: day's orders; rider: ready deliveries
SELECT order_id, customer, scheduled_date, design_notes FROM order_summary WHERE status IN ('confirmed','in progress') ORDER BY scheduled_date;
SELECT order_id, delivery_address FROM orders WHERE order_type='delivery' AND status='ready';
-- unpaid orders
SELECT order_id, customer, amount_owed FROM order_summary WHERE amount_owed > 0;
-- sales by product
SELECT pr.name, SUM(oi.quantity) qty, SUM(oi.quantity*oi.unit_price) revenue
FROM order_item oi JOIN product pr USING (product_id) GROUP BY pr.name ORDER BY revenue DESC;
-- ingredients needed for one product (recipe)
SELECT i.name, r.qty_required, i.unit FROM recipe r JOIN ingredient i USING (ingredient_id)
WHERE r.product_id = 1;

-- ===== 3. PAYMENT PROCEDURE (UC2) =====
-- New order has no payment: status stays pending
SELECT order_id, status, total, paid, amount_owed FROM order_summary WHERE order_id = (SELECT MAX(order_id) FROM orders);
-- Advance below 50% does NOT confirm
DO $$ DECLARE v INT; BEGIN SELECT MAX(order_id) INTO v FROM orders; CALL record_payment(v,'advance',100,'cash'); END $$;
SELECT status, total, paid FROM order_summary WHERE order_id = (SELECT MAX(order_id) FROM orders);
-- Top up to 50%: order becomes confirmed
DO $$ DECLARE v INT; BEGIN SELECT MAX(order_id) INTO v FROM orders; CALL record_payment(v,'advance',3500,'online'); END $$;
SELECT status, total, paid, amount_owed FROM order_summary WHERE order_id = (SELECT MAX(order_id) FROM orders);
-- Balance payment
DO $$ DECLARE v INT; o NUMERIC; BEGIN SELECT MAX(order_id) INTO v FROM orders;
  SELECT amount_owed INTO o FROM order_summary WHERE order_id = v;
  CALL record_payment(v,'balance',o,'e-card');
END $$;
SELECT status, total, paid, amount_owed FROM order_summary WHERE order_id = (SELECT MAX(order_id) FROM orders);

-- ===== 4. UPDATE =====
-- 4.1 Price change must NOT alter old orders (R5)
UPDATE product SET price = 3800 WHERE product_id = 1;
SELECT unit_price FROM order_item WHERE order_id = 3 AND product_id = 1;   -- still 3500
UPDATE product SET price = 3500 WHERE product_id = 1;                      -- restore
-- 4.2 Update customer email and address
UPDATE customer SET email='fatima.ali@example.com', address='New address, Karachi' WHERE customer_id = 1;
-- 4.3 Update stock after purchase
UPDATE ingredient SET stock_qty = stock_qty + 20 WHERE name = 'Sugar';
SELECT name, stock_qty, reorder_level FROM ingredient WHERE name='Sugar';
SELECT name FROM low_stock;                                                -- Sugar no longer listed
-- 4.4 Reassign order to another employee
UPDATE orders SET emp_id = (SELECT emp_id FROM employee WHERE name='Sana Iqbal') WHERE order_id = 1;

-- ===== 5. STOCK TRIGGER =====
SELECT name, stock_qty FROM ingredient ORDER BY name;                      -- before
UPDATE orders SET status='in progress' WHERE order_id = 1;                 -- fires trg_deduct_stock
SELECT name, stock_qty FROM ingredient ORDER BY name;                      -- after: flour, sugar, butter, eggs, box reduced
UPDATE orders SET status='ready' WHERE order_id = 1;

-- ===== 6. REFUND TRIGGER =====
-- Allowed: order not ready yet (order 3 is confirmed)
CALL record_payment(3,'refund',500,'online');
SELECT * FROM payment WHERE order_id = 3;
-- Not allowed: order 1 is ready
DO $$ BEGIN
  CALL record_payment(1,'refund',500,'online');
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (refund on ready order): %', SQLERRM; END $$;

-- ===== 7. CONSTRAINT TESTS (each should print EXPECTED FAILURE) =====
DO $$ BEGIN  -- R8: less than 7 days notice
  INSERT INTO orders (scheduled_date,order_type,customer_id,emp_id) VALUES (CURRENT_DATE+3,'pickup',1,1);
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (1 week notice): %', SQLERRM; END $$;
DO $$ BEGIN  -- R7: delivery needs address
  INSERT INTO orders (scheduled_date,order_type,customer_id,emp_id) VALUES (CURRENT_DATE+10,'delivery',1,1);
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (delivery without address): %', SQLERRM; END $$;
DO $$ BEGIN  -- invalid payment method
  INSERT INTO payment (order_id,payment_type,amount,method) VALUES (1,'advance',100,'cheque');
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (bad payment method): %', SQLERRM; END $$;
DO $$ BEGIN  -- invalid status
  UPDATE orders SET status='lost' WHERE order_id = 2;
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (bad status): %', SQLERRM; END $$;
DO $$ BEGIN  -- order without customer
  INSERT INTO orders (scheduled_date,order_type,emp_id) VALUES (CURRENT_DATE+10,'pickup',1);
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (no customer): %', SQLERRM; END $$;
DO $$ BEGIN  -- ingredient without supplier
  INSERT INTO ingredient (name,unit) VALUES ('Mystery','kg');
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (no supplier): %', SQLERRM; END $$;
DO $$ BEGIN  -- negative stock
  UPDATE ingredient SET stock_qty = -5 WHERE name='Flour';
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (negative stock): %', SQLERRM; END $$;
DO $$ BEGIN  -- zero quantity
  INSERT INTO order_item (order_id,item_no,product_id,quantity,unit_price) VALUES (2,9,1,0,100);
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (quantity 0): %', SQLERRM; END $$;
DO $$ BEGIN  -- delete supplier still used by ingredients
  DELETE FROM supplier WHERE supplier_id = 1;
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (supplier in use): %', SQLERRM; END $$;
DO $$ BEGIN  -- duplicate customer email
  INSERT INTO customer (first_name,last_name,email) VALUES ('X','Y','usman@example.com');
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (duplicate email): %', SQLERRM; END $$;

-- ===== 8. DELETE =====
-- 8.1 Remove one phone number
DELETE FROM customer_phone WHERE customer_id = 1 AND phone = '0321-7654321';
-- 8.2 Cancel an order (soft delete, keeps history) - recommended in the app
UPDATE orders SET status='cancelled' WHERE order_id = 2;
-- 8.3 Hard delete an order: items are removed automatically (ON DELETE CASCADE)
INSERT INTO orders (scheduled_date,order_type,customer_id,emp_id) VALUES (CURRENT_DATE+12,'pickup',2,1);
DO $$ DECLARE v INT; BEGIN SELECT MAX(order_id) INTO v FROM orders; CALL add_order_item(v, 4, 1); END $$;
DELETE FROM orders WHERE order_id = (SELECT MAX(order_id) FROM orders);
-- 8.4 Delete a customer who has orders: should fail
DO $$ BEGIN
  DELETE FROM customer WHERE customer_id = 1;
EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'EXPECTED FAILURE (customer has orders): %', SQLERRM; END $$;
-- 8.5 Delete a customer with no orders: phones are removed too (CASCADE)
DELETE FROM customer WHERE email='zara@example.com' AND NOT EXISTS (SELECT 1 FROM orders WHERE customer_id = customer.customer_id);
-- (Zara has an order, so nothing is deleted. Add a throwaway customer to test:)
INSERT INTO customer (first_name,last_name,email) VALUES ('Temp','User','temp@example.com');
INSERT INTO customer_phone SELECT customer_id,'0300-0000000' FROM customer WHERE email='temp@example.com';
DELETE FROM customer WHERE email='temp@example.com';
SELECT count(*) AS leftover_phones FROM customer_phone WHERE phone='0300-0000000';  -- 0

-- ===== 9. FINAL CHECK =====
SELECT * FROM order_summary ORDER BY order_id;
