-- STRATOCRUX DATA / POSTGRESQL PERFORMANCE PATTERNS
-- Original synthetic practice data for the "PostgreSQL: 8 Performance Patterns" lesson.
-- All tables are isolated in performance_lab so they do not collide with Commerce,
-- Media, Marketing, or the JOIN demo datasets.

CREATE SCHEMA IF NOT EXISTS performance_lab;

CREATE TABLE performance_lab.customers (
    customer_id integer PRIMARY KEY,
    customer_name text NOT NULL,
    region text NOT NULL,
    signup_date date NOT NULL
);

INSERT INTO performance_lab.customers (customer_id, customer_name, region, signup_date)
SELECT
    g,
    'Customer ' || LPAD(g::text, 4, '0'),
    CASE g % 5
        WHEN 0 THEN 'North'
        WHEN 1 THEN 'South'
        WHEN 2 THEN 'East'
        WHEN 3 THEN 'West'
        ELSE 'Central'
    END,
    DATE '2023-01-01' + (g % 900)
FROM generate_series(1, 5000) AS g;

CREATE TABLE performance_lab.orders (
    order_id integer PRIMARY KEY,
    customer_id integer NOT NULL REFERENCES performance_lab.customers(customer_id),
    order_date date NOT NULL,
    order_status text NOT NULL,
    amount numeric(10,2) NOT NULL,
    reference_code text NOT NULL
);

-- Deliberately no secondary index on customer_id, order_date or reference_code.
-- Learners can add indexes and compare query plans themselves.
INSERT INTO performance_lab.orders
    (order_id, customer_id, order_date, order_status, amount, reference_code)
SELECT
    g,
    ((g - 1) % 5000) + 1,
    DATE '2025-01-01' + ((g * 13) % 730),
    CASE g % 5
        WHEN 0 THEN 'Delivered'
        WHEN 1 THEN 'Processing'
        WHEN 2 THEN 'Shipped'
        WHEN 3 THEN 'Returned'
        ELSE 'Cancelled'
    END,
    ROUND((25 + ((g * 17) % 970) / 10.0)::numeric, 2),
    'ORD-' || TO_CHAR(DATE '2025-01-01' + ((g * 13) % 730), 'YYYYMM')
        || '-' || LPAD(g::text, 6, '0')
FROM generate_series(1, 30000) AS g;

CREATE TABLE performance_lab.flash_sale_orders (
    order_id integer PRIMARY KEY,
    order_date date NOT NULL,
    region text NOT NULL,
    order_total numeric(10,2) NOT NULL
);

CREATE INDEX performance_lab_flash_sale_date_idx
    ON performance_lab.flash_sale_orders(order_date);

-- Establish planner statistics on a modest, broadly distributed starting set.
INSERT INTO performance_lab.flash_sale_orders
    (order_id, order_date, region, order_total)
SELECT
    g,
    DATE '2026-09-01' + (g % 60),
    CASE g % 4
        WHEN 0 THEN 'North'
        WHEN 1 THEN 'South'
        WHEN 2 THEN 'East'
        ELSE 'West'
    END,
    ROUND((40 + (g % 400) / 4.0)::numeric, 2)
FROM generate_series(1, 3000) AS g;

ANALYZE performance_lab.flash_sale_orders;

-- A sudden sale-day load arrives after ANALYZE. The statistics are now stale
-- until learners run ANALYZE again.
INSERT INTO performance_lab.flash_sale_orders
    (order_id, order_date, region, order_total)
SELECT
    g,
    DATE '2026-11-29',
    CASE g % 4
        WHEN 0 THEN 'North'
        WHEN 1 THEN 'South'
        WHEN 2 THEN 'East'
        ELSE 'West'
    END,
    ROUND((50 + (g % 600) / 5.0)::numeric, 2)
FROM generate_series(3001, 15000) AS g;

CREATE TABLE performance_lab.event_log (
    event_id integer PRIMARY KEY,
    occurred_at timestamp NOT NULL,
    event_type text NOT NULL,
    event_status text NOT NULL,
    payload text NOT NULL
);

INSERT INTO performance_lab.event_log
    (event_id, occurred_at, event_type, event_status, payload)
SELECT
    g,
    TIMESTAMP '2026-01-01 00:00:00' + (g * INTERVAL '3 minutes'),
    CASE g % 4
        WHEN 0 THEN 'order_created'
        WHEN 1 THEN 'payment_checked'
        WHEN 2 THEN 'shipment_updated'
        ELSE 'retry'
    END,
    CASE WHEN g % 7 = 0 THEN 'retry' ELSE 'complete' END,
    'Synthetic event payload ' || g
FROM generate_series(1, 6000) AS g;

CREATE TABLE performance_lab.monthly_orders (
    order_id integer NOT NULL,
    order_date date NOT NULL,
    region text NOT NULL,
    amount numeric(10,2) NOT NULL
) PARTITION BY RANGE (order_date);

CREATE TABLE performance_lab.monthly_orders_2026_01
    PARTITION OF performance_lab.monthly_orders
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

CREATE TABLE performance_lab.monthly_orders_2026_02
    PARTITION OF performance_lab.monthly_orders
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

CREATE TABLE performance_lab.monthly_orders_2026_03
    PARTITION OF performance_lab.monthly_orders
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');

INSERT INTO performance_lab.monthly_orders
    (order_id, order_date, region, amount)
SELECT
    g,
    DATE '2026-01-01' + (g % 90),
    CASE g % 4
        WHEN 0 THEN 'North'
        WHEN 1 THEN 'South'
        WHEN 2 THEN 'East'
        ELSE 'West'
    END,
    ROUND((35 + (g % 350) / 3.0)::numeric, 2)
FROM generate_series(1, 3000) AS g;

ANALYZE performance_lab.orders;
ANALYZE performance_lab.customers;
ANALYZE performance_lab.event_log;
ANALYZE performance_lab.monthly_orders;
