# Smart Expense Tracker API

A REST API built with Node.js, Express.js, and ES6 modules for recording,
viewing, filtering, summarizing, searching, and deleting personal expenses.
Expenses are persisted in a local JSON file, so no
database setup is required.

## Requirements

- Node.js 18 or newer
- npm

## Install dependencies

From the repository root, run:

```bash
npm install
```

## Start the server

```bash
npm start
```

The server starts at `http://localhost:3000` by default. To use a different
port, set the `PORT` environment variable before starting the server.

For development with automatic restart:

```bash
npm run dev
```

## Run the tests

```bash
npm test
```

The tests use isolated temporary JSON files and do not modify
`src/data/expenses.json`.

## Expense format

```json
{
  "success": true,
  "message": "Expense added successfully",
  "expense": {
    "id": "generated-by-the-server",
    "title": "Lunch",
    "amount": 250.5,
    "category": "Food",
    "date": "2026-08-01"
  }
}
```

The client sends `title`, `amount`, `category`, and `date`. The API generates a
unique `id`. Amount must be a positive number, and date must be a real calendar
date in `YYYY-MM-DD` format.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Check whether the API is running |
| `POST` | `/api/expenses/addExpense` | Add an expense |
| `GET` | `/api/expenses/getExpenses` | View all expenses |
| `GET` | `/api/expenses/getExpenses?category=Food` | Filter expenses by category |
| `GET` | `/api/expenses/totals` | Get overall and category totals |
| `GET` | `/api/expenses/totals?category=Food` | Get a total for one category |
| `DELETE` | `/api/expenses/:id` | Delete an expense |
| `GET` | `/api/expenses/search?q=lunch` | Search expenses (optional bonus) |

Category filtering, category grouping, and search are case-insensitive. If
`Food` and `food` both exist, their amounts are combined under the spelling that
was stored first.

## Example requests

### Add an expense

```bash
curl http://localhost:3000/api/expenses/getExpenses
  -H "Content-Type: application/json" \
  -d '{"title":"Lunch","amount":250.50,"category":"Food","date":"2026-08-01"}'
```

Example response (`201 Created`):

```json
{
  "success": true,
  "message": "Expense added successfully",
  "expense": {
    "id": "9b339604-40e7-4ad4-ae52-7d106543ff2f",
    "title": "Lunch",
    "amount": 250.5,
    "category": "Food",
    "date": "2026-08-01"
  }
}
```

### View or filter expenses

```bash
curl http://localhost:3000/api/expenses
curl "http://localhost:3000/api/expenses?category=Food"
```

### Calculate totals

```bash
curl http://localhost:3000/api/expenses/totals
curl "http://localhost:3000/api/expenses/totals?category=Food"
```

Example overall response:

```json
{
  "success": true,
  "overall": 450.5,
  "byCategory": {
    "Food": 250.5,
    "Travel": 200
  }
}
```

### Search expenses (optional bonus)

```bash
curl "http://localhost:3000/api/expenses/search?q=lunch"
```

Search matches both the title and category.

### Delete an expense

```bash
curl -X DELETE http://localhost:3000/api/expenses/EXPENSE_ID
```

A successful deletion returns `200 OK` with a confirmation message. An unknown
ID returns `404 Not Found`.

## Project structure

```text
smart-expense-tracker-api/
├── README.md
├── AI_NOTES.md
├── package.json
├── src/
│   ├── app.js
│   ├── index.js
│   ├── controllers/
│   ├── data/
│   ├── routes/
│   └── utils/
└── tests/
```

## Design decisions

- The project uses modern ES6 module syntax (`import` and `export`) through the
  `"type": "module"` package setting.
- Each controller uses a direct `try/catch`, clear validation, and a consistent
  `{ success, message }` response style.
- JSON reading and writing are kept in two small utility functions.
- The application factory accepts a different data-file path, allowing tests to
  run without touching real application data.
- Monetary totals are calculated in paise/cents and converted back to decimal
  values to avoid common floating-point addition errors.
- Search is the only optional bonus included, as requested by the assignment.
