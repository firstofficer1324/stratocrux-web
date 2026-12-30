STRATOCRUX DATA / SQL JOINS VIDEO DEMO

Schema: join_demo
Tables: customers, orders, support_tickets, months

This is an original synthetic dataset matching the examples in the StratoCrux Data video
“SQL JOINs: Why Your Rows Multiply”. All names and records are fictional.

Expected data:
- customers: Ava (1), Ben (2), Cara (3)
- orders: 101 / Ava / 70, 102 / Ava / 50, 103 / Ben / 40, 104 / guest / 25 (NULL customer_id)
- support_tickets: 901, 902, 903, all belonging to Ava
- months: January and February

The schema is intentionally separate from public so these simple table names do not collide
with the existing Commerce dataset's public.customers and public.orders tables. Use fully
qualified names such as join_demo.customers in the SQL Lab.

A fresh page load or SQL Lab reset recreates this dataset from joins.sql.
