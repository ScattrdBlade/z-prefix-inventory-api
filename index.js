const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(cors());
app.use(express.json());

const itemsQuery = 'SELECT items.*, users.username FROM items JOIN users ON users.id = items.user_id';

function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Please log in' });
  }
  next();
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function itemError(body) {
  if (!clean(body.item_name)) {
    return 'Name is required';
  }
  const quantity = Number(body.quantity);
  if (body.quantity === '' || !Number.isInteger(quantity) || quantity < 0) {
    return 'Quantity must be a whole number of 0 or more';
  }
}

app.get('/', (req, res) => {
  res.send('Inventory API is running');
});

app.post('/users', async (req, res) => {
  const first_name = clean(req.body.first_name);
  const last_name = clean(req.body.last_name);
  const username = clean(req.body.username);
  const password = req.body.password;

  if (!first_name || !last_name || !username || !clean(password)) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const hash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    'INSERT INTO users (first_name, last_name, username, password) VALUES ($1, $2, $3, $4) RETURNING id, username',
    [first_name, last_name, username, hash]
  );
  res.status(201).json(result.rows[0]);
});

app.post('/login', async (req, res) => {
  const username = clean(req.body.username);
  const password = req.body.password;
  const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  const user = result.rows[0];

  if (!user || !clean(password) || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
  res.json({ id: user.id, first_name: user.first_name, token });
});

app.get('/items', async (req, res) => {
  const result = await pool.query(itemsQuery + ' ORDER BY items.id');
  res.json(result.rows);
});

app.get('/my-items', requireAuth, async (req, res) => {
  const result = await pool.query(itemsQuery + ' WHERE items.user_id = $1 ORDER BY items.id', [req.user.id]);
  res.json(result.rows);
});

app.get('/items/:id', async (req, res) => {
  const result = await pool.query(itemsQuery + ' WHERE items.id = $1', [req.params.id]);
  if (!result.rows.length) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json(result.rows[0]);
});

app.post('/items', requireAuth, async (req, res) => {
  const error = itemError(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const result = await pool.query(
    'INSERT INTO items (user_id, item_name, description, quantity) VALUES ($1, $2, $3, $4) RETURNING *',
    [req.user.id, clean(req.body.item_name), clean(req.body.description), Number(req.body.quantity)]
  );
  res.status(201).json(result.rows[0]);
});

app.patch('/items/:id', requireAuth, async (req, res) => {
  const found = await pool.query('SELECT * FROM items WHERE id = $1', [req.params.id]);
  const item = found.rows[0];
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  if (item.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own items' });
  }
  const body = { ...item, ...req.body };
  const error = itemError(body);
  if (error) {
    return res.status(400).json({ error });
  }

  const result = await pool.query(
    'UPDATE items SET item_name = $1, description = $2, quantity = $3 WHERE id = $4 RETURNING *',
    [clean(body.item_name), clean(body.description), Number(body.quantity), item.id]
  );
  res.json(result.rows[0]);
});

app.delete('/items/:id', requireAuth, async (req, res) => {
  const found = await pool.query('SELECT * FROM items WHERE id = $1', [req.params.id]);
  const item = found.rows[0];
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  if (item.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own items' });
  }

  await pool.query('DELETE FROM items WHERE id = $1', [item.id]);
  res.json({ message: 'Item deleted' });
});

app.use((err, req, res, next) => {
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Username already taken' });
  }
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
