const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function setup() {
  await pool.query(`
    DROP TABLE IF EXISTS items, users;

    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );

    CREATE TABLE items (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      item_name TEXT NOT NULL,
      description TEXT,
      quantity INTEGER NOT NULL
    );
  `);

  await pool.query(
    'INSERT INTO users (first_name, last_name, username, password) VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)',
    [
      'Cody', 'Shitagi', 'cshitagi', bcrypt.hashSync('password123', 10),
      'Jacob', 'Griffith', 'jgriffith', bcrypt.hashSync('password123', 10),
    ]
  );

  await pool.query(`
    INSERT INTO items (user_id, item_name, description, quantity) VALUES
    (1, 'B58 Catless Downpipe', 'Catless downpipe for the B58 in the G20 M340i and G29 Z4 M40i. Needed for a Stage 2 map on MHD or BM3, flashed with the cat delete option turned on.', 3),
    (1, 'Aluminum Charge Pipe', 'Replaces the stock plastic charge pipe, which can crack at Stage 2 boost.', 5),
    (1, 'Front Mount Intercooler', 'Larger intercooler for the B58. Keeps intake temps down on back to back pulls.', 2),
    (1, 'Port Injection Kit', 'Port injection kit for the B58 so the car can run E50 or more on a Stage 3 map. Comes with injectors, fuel rail and wiring harness. Needs the MHD flex fuel add-on.', 1),
    (2, 'N55 Hybrid Turbo', 'Bolt-on hybrid turbo for the N55 in the F30 335i and F22 M235i. Fits in the stock location and needs a Stage 3 map on MHD or BM3 before the car is driven.', 2),
    (2, 'Spark Plugs', 'One step colder spark plugs, gapped to .022 for Stage 2+ boost.', 36),
    (2, 'Ignition Coils', 'Uprated ignition coils that help stop misfires on Stage 2+ and ethanol maps.', 12),
    (2, 'S55 Low Pressure Fuel Pump', 'Upgraded low pressure fuel pump for the S55 in the F80 M3 and F82 M4. The stock pump runs out of flow on a Stage 3 E85 map, so this one is a must for that setup.', 4)
  `);

  await pool.end();
  console.log('Database is set up');
}

setup();
