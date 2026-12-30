-- STRATOCRUX DATA / ORIGINAL SYNTHETIC DATASET: SQL JOINS VIDEO DEMO
-- This schema intentionally isolates the video examples from the existing Commerce tables.
-- All people, orders and tickets below are fictional and created for learning.
DROP SCHEMA IF EXISTS join_demo CASCADE;
CREATE SCHEMA join_demo;

CREATE TABLE join_demo.customers (
    customer_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE join_demo.orders (
    order_id INTEGER PRIMARY KEY,
    customer_id INTEGER NULL REFERENCES join_demo.customers(customer_id),
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0)
);

CREATE TABLE join_demo.support_tickets (
    ticket_id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES join_demo.customers(customer_id)
);

CREATE TABLE join_demo.months (
    month_id INTEGER PRIMARY KEY,
    month_name TEXT NOT NULL UNIQUE
);

INSERT INTO join_demo.customers (customer_id, name) VALUES
    (1, 'Ava'),
    (2, 'Ben'),
    (3, 'Cara');

INSERT INTO join_demo.orders (order_id, customer_id, amount) VALUES
    (101, 1, 70.00),
    (102, 1, 50.00),
    (103, 2, 40.00),
    (104, NULL, 25.00);

INSERT INTO join_demo.support_tickets (ticket_id, customer_id) VALUES
    (901, 1),
    (902, 1),
    (903, 1);

INSERT INTO join_demo.months (month_id, month_name) VALUES
    (1, 'January'),
    (2, 'February');
