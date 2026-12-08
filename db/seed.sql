-- Sample data for the bakery database. Run AFTER schema.sql.
INSERT INTO employee (name, role, address, phone) VALUES
 ('Saima Rashid','owner','Karachi','0333-2363144'),
 ('Ayesha Khan','kitchen helper','Karachi','0300-1111111'),
 ('Bilal Ahmed','rider','Karachi','0311-2222222');

INSERT INTO customer (first_name,last_name,email,address) VALUES
 ('Fatima','Ali','fatima@example.com','House 12, Gulshan, Karachi'),
 ('Usman','Sheikh','usman@example.com','Flat 5, DHA Phase 6, Karachi'),
 ('Hira','Malik','hira@example.com','Block 3, Clifton, Karachi');

INSERT INTO customer_phone VALUES
 (1,'0300-1234567'),(1,'0321-7654321'),(2,'0333-9876543'),(3,'0345-1122334');

INSERT INTO supplier (name,email,address,phone) VALUES
 ('Karachi Baking Supplies','kbs@example.com','Saddar, Karachi','021-1111111'),
 ('Box and Wrap Co','box@example.com','Korangi, Karachi','021-2222222'),
 ('Decor House','decor@example.com','Tariq Road, Karachi','021-3333333');
 
INSERT INTO product (name,category,price) VALUES
 ('Custom Cake (1 lb)','Cake',3500),
 ('Custom Cake (2 lb)','Cake',6500),
 ('Custom Cupcakes (box of 6)','Cupcakes',1800),
 ('Mini Cupcakes (box of 12)','Cupcakes',1500),
 ('Cinnamon Rolls (box of 6)','Rolls',1600);

INSERT INTO ingredient (name,unit,stock_qty,reorder_level,supplier_id) VALUES
 ('Flour','kg',20,10,1),
 ('Sugar','kg',8,10,1),
 ('Butter','kg',6,5,1),
 ('Eggs','pcs',60,30,1),
 ('Cake box','pcs',15,20,2),
 ('Sprinkles','g',500,200,3),
 ('Cinnamon','g',300,100,1);

INSERT INTO recipe VALUES
 (1,1,0.5),(1,2,0.4),(1,3,0.25),(1,4,4),(1,5,1),
 (2,1,1),(2,2,0.8),(2,3,0.5),(2,4,8),(2,5,1),
 (3,1,0.3),(3,2,0.2),(3,3,0.15),(3,6,30),
 (4,1,0.3),(4,2,0.2),(4,3,0.15),
 (5,1,0.4),(5,2,0.15),(5,3,0.2),(5,7,20);

INSERT INTO orders (order_date,status,scheduled_date,order_type,delivery_address,design_notes,customer_id,emp_id) VALUES
 (CURRENT_DATE,'confirmed',CURRENT_DATE+10,'delivery','House 12, Gulshan, Karachi','Chocolate, 2 lb, pink floral design, "Happy Birthday Sara"',1,1),
 (CURRENT_DATE,'pending',CURRENT_DATE+8,'pickup',NULL,'Vanilla cupcakes, blue theme, football toppers',2,1),
 (CURRENT_DATE,'confirmed',CURRENT_DATE+14,'delivery','Block 3, Clifton, Karachi','Wedding mini cupcakes, gold and white; plus 1 lb red velvet cake',3,1);

INSERT INTO order_item VALUES
 (1,1,2,1,6500),
 (2,1,3,2,1800),
 (3,1,4,3,1500),(3,2,1,1,3500);

INSERT INTO payment (order_id,payment_type,amount,method) VALUES
 (1,'advance',3250,'online'),
 (3,'advance',4000,'e-card');
