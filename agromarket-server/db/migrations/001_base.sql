BEGIN;
CREATE TABLE IF NOT EXISTS users(id serial PRIMARY KEY,name text NOT NULL,email text UNIQUE NOT NULL,password_hash text NOT NULL,role text NOT NULL DEFAULT 'buyer' CHECK(role IN ('buyer','farmer','admin')));
CREATE TABLE IF NOT EXISTS products(id serial PRIMARY KEY,name text NOT NULL,price integer NOT NULL CHECK(price>0),category text NOT NULL,farmer_id integer NOT NULL REFERENCES users(id),image text NOT NULL DEFAULT '');
COMMIT;
