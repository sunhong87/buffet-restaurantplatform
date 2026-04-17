-- Create the application schema if it doesn't already exist.
-- GORM auto-migrate (run by the backend on startup) will create the tables;
-- this script only needs to ensure the schema exists beforehand.

CREATE SCHEMA IF NOT EXISTS buffet_db;
