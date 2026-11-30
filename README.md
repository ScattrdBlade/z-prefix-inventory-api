# Inventory API

Express + PostgreSQL API for the Inventory Manager app.

- Deployed API: https://z-prefix-inventory-server.onrender.com
- Live site: https://z-prefix-inventory.onrender.com
- Front end repo: https://github.com/ScattrdBlade/z-prefix-inventory-client

The API is on a free host, so the first request can take about a minute while it wakes up.

## Setup

1. Start a Postgres container:
   ```
   docker run --name inventory-db -e POSTGRES_PASSWORD=docker -e POSTGRES_DB=inventory -p 5432:5432 -d postgres
   ```
2. Copy `.env.example` to `.env`. It sets `DATABASE_URL` and `JWT_SECRET`.
3. Install, create the tables and seed data, then start the server:
   ```
   npm install
   npm run setup
   npm run dev
   ```

The API runs on http://localhost:8080. Requires Node 22.

`npm run setup` drops and recreates the tables, so only run it when you want to reset the data.

## Endpoints

| Method | Route | Login required | Description |
|---|---|---|---|
| GET | `/` | No | Check that the API is running |
| GET | `/items` | No | All items |
| GET | `/items/:id` | No | One item |
| GET | `/my-items` | Yes | Items for the logged in user |
| POST | `/users` | No | Create an account |
| POST | `/login` | No | Log in, returns a token |
| POST | `/items` | Yes | Create an item |
| PATCH | `/items/:id` | Yes (owner) | Update an item |
| DELETE | `/items/:id` | Yes (owner) | Delete an item |

Send the token as `Authorization: Bearer <token>` for routes that need a login.

## Test accounts

| Username | Password |
|---|---|
| cshitagi | password123 |
| jgriffith | password123 |
