-- Bakery Ordering and Inventory System (PostgreSQL)
CREATE TABLE customer (
  customer_id SERIAL PRIMARY KEY,
  first_name  VARCHAR(50) NOT NULL,
  last_name   VARCHAR(50) NOT NULL,
  email       VARCHAR(100) UNIQUE,
  address     VARCHAR(200)
);

CREATE TABLE customer_phone (
  customer_id INT NOT NULL REFERENCES customer ON DELETE CASCADE,
  phone       VARCHAR(20) NOT NULL,
  PRIMARY KEY (customer_id, phone)
);

CREATE TABLE employee (
  emp_id  SERIAL PRIMARY KEY,
  name    VARCHAR(100) NOT NULL,
  role    VARCHAR(30) NOT NULL CHECK (role IN ('owner','kitchen helper','rider')),
  address VARCHAR(200),
  phone   VARCHAR(20)
);

CREATE TABLE supplier (
  supplier_id SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(100),
  address     VARCHAR(200),
  phone       VARCHAR(20)
);

CREATE TABLE product (
  product_id SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  category   VARCHAR(50) NOT NULL,
  price      NUMERIC(10,2) NOT NULL CHECK (price > 0)
);

CREATE TABLE ingredient (
  ingredient_id SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  unit          VARCHAR(20) NOT NULL,
  stock_qty     NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  reorder_level NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
  supplier_id   INT NOT NULL REFERENCES supplier
);

CREATE TABLE recipe (
  product_id    INT NOT NULL REFERENCES product ON DELETE CASCADE,
  ingredient_id INT NOT NULL REFERENCES ingredient,
  qty_required  NUMERIC(10,3) NOT NULL CHECK (qty_required > 0),
  PRIMARY KEY (product_id, ingredient_id)
);

CREATE TABLE orders (
  order_id         SERIAL PRIMARY KEY,
  order_date       DATE NOT NULL DEFAULT CURRENT_DATE,
  status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','in progress','ready','delivered','collected','cancelled')),
  scheduled_date   DATE NOT NULL,
  order_type       VARCHAR(10) NOT NULL CHECK (order_type IN ('pickup','delivery')),
  delivery_address VARCHAR(200),
  design_notes     TEXT,
  customer_id      INT NOT NULL REFERENCES customer,
  emp_id           INT NOT NULL REFERENCES employee,
  CHECK (order_type = 'pickup' OR delivery_address IS NOT NULL),
  CHECK (scheduled_date >= order_date + 7)
);

CREATE TABLE order_item (
  order_id   INT NOT NULL REFERENCES orders ON DELETE CASCADE,
  item_no    INT NOT NULL,
  product_id INT NOT NULL REFERENCES product,
  quantity   INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (order_id, item_no)
);

CREATE TABLE payment (
  payment_id   SERIAL PRIMARY KEY,
  order_id     INT NOT NULL REFERENCES orders,
  payment_type VARCHAR(10) NOT NULL CHECK (payment_type IN ('advance','balance','refund')),
  amount       NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  method       VARCHAR(10) NOT NULL CHECK (method IN ('online','e-card','cash')),
  pay_date     DATE NOT NULL DEFAULT CURRENT_DATE
);
ALTER TABLE orders
ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'pending'
CHECK (approval_status IN ('pending', 'approved', 'rejected'));

