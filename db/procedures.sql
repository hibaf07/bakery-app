-- Views, stored procedures and triggers. Run AFTER schema.sql and seed.sql.

-- VIEW: total, paid and amount owed per order
CREATE OR REPLACE VIEW order_summary AS
SELECT o.order_id, c.first_name || ' ' || c.last_name AS customer,
       o.scheduled_date, o.order_type, o.status, o.design_notes,
       COALESCE(t.total,0) AS total,
       COALESCE(p.paid,0)  AS paid,
       COALESCE(t.total,0) - COALESCE(p.paid,0) AS amount_owed
FROM orders o
JOIN customer c ON c.customer_id = o.customer_id
LEFT JOIN (SELECT order_id, SUM(quantity*unit_price) total FROM order_item GROUP BY order_id) t USING (order_id)
LEFT JOIN (SELECT order_id,
                  SUM(CASE WHEN payment_type='refund' THEN -amount ELSE amount END) paid
           FROM payment GROUP BY order_id) p USING (order_id);

-- VIEW: ingredients at or below reorder level, with supplier (rule R16)
CREATE OR REPLACE VIEW low_stock AS
SELECT i.ingredient_id, i.name, i.unit, i.stock_qty, i.reorder_level,
       s.name AS supplier, s.phone AS supplier_phone
FROM ingredient i JOIN supplier s USING (supplier_id)
WHERE i.stock_qty <= i.reorder_level;

-- PROCEDURE: add an item to an order, copying the current product price (rule R5)
CREATE OR REPLACE PROCEDURE add_order_item(p_order INT, p_product INT, p_qty INT)
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO order_item (order_id, item_no, product_id, quantity, unit_price)
  SELECT p_order,
         COALESCE((SELECT MAX(item_no) FROM order_item WHERE order_id = p_order),0) + 1,
         p_product, p_qty, price
  FROM product WHERE product_id = p_product;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product % does not exist', p_product; END IF;
END $$;

-- PROCEDURE: record a payment; confirms the order once 50% advance is received (rule R9)
CREATE OR REPLACE PROCEDURE record_payment(p_order INT, p_type VARCHAR, p_amount NUMERIC, p_method VARCHAR)
LANGUAGE plpgsql AS $$
DECLARE v_total NUMERIC; v_paid NUMERIC;
BEGIN
  INSERT INTO payment (order_id, payment_type, amount, method) VALUES (p_order, p_type, p_amount, p_method);
  SELECT total, paid INTO v_total, v_paid FROM order_summary WHERE order_id = p_order;
  IF v_total > 0 AND v_paid >= v_total * 0.5 THEN
    UPDATE orders SET status = 'confirmed' WHERE order_id = p_order AND status = 'pending';
  END IF;
END $$;

-- TRIGGER: refund only if the product is not ready (rule R12)
CREATE OR REPLACE FUNCTION check_refund() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_status VARCHAR;
BEGIN
  IF NEW.payment_type = 'refund' THEN
    SELECT status INTO v_status FROM orders WHERE order_id = NEW.order_id;
    IF v_status IN ('ready','delivered','collected') THEN
      RAISE EXCEPTION 'Refund not allowed: order is already %', v_status;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_check_refund ON payment;
CREATE TRIGGER trg_check_refund BEFORE INSERT ON payment
FOR EACH ROW EXECUTE FUNCTION check_refund();

-- TRIGGER: deduct ingredient stock (from recipes) when an order goes 'in progress'
CREATE OR REPLACE FUNCTION deduct_stock() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'in progress' AND OLD.status <> 'in progress' THEN
    UPDATE ingredient i
    SET stock_qty = i.stock_qty - u.used
    FROM (SELECT r.ingredient_id, SUM(r.qty_required * oi.quantity) AS used
          FROM order_item oi JOIN recipe r USING (product_id)
          WHERE oi.order_id = NEW.order_id GROUP BY r.ingredient_id) u
    WHERE i.ingredient_id = u.ingredient_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_deduct_stock ON orders;
CREATE TRIGGER trg_deduct_stock AFTER UPDATE OF status ON orders
FOR EACH ROW EXECUTE FUNCTION deduct_stock();
