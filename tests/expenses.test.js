import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

let testDirectory;
let app;

test.beforeEach(() => {
  testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "expense-api-test-"));
  const dataFilePath = path.join(testDirectory, "expenses.json");
  app = createApp(dataFilePath);
});

test.afterEach(() => {
  fs.rmSync(testDirectory, { recursive: true, force: true });
});

async function createExpense(overrides = {}) {
  return request(app)
    .post("/api/expenses")
    .send({
      title: "Lunch",
      amount: 250.5,
      category: "Food",
      date: "2026-08-01",
      ...overrides,
    });
}

test("health endpoint reports that the API is running", async () => {
  const response = await request(app).get("/health");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    message: "API is running",
  });
});

test("POST /api/expenses creates and persists a valid expense", async () => {
  const createResponse = await createExpense();

  assert.equal(createResponse.status, 201);
  assert.equal(createResponse.body.success, true);
  assert.match(createResponse.body.expense.id, /^[0-9a-f-]{36}$/);
  assert.equal(createResponse.body.expense.title, "Lunch");

  const listResponse = await request(app).get("/api/expenses");
  assert.equal(listResponse.status, 200);
  assert.equal(listResponse.body.expenses.length, 1);
  assert.deepEqual(listResponse.body.expenses[0], createResponse.body.expense);
});

test("POST /api/expenses rejects missing or invalid fields", async () => {
  const response = await request(app).post("/api/expenses").send({
    title: " ",
    amount: -5,
    category: "",
    date: "2026-02-30",
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Validation failed");
  assert.equal(response.body.errors.length, 4);
});

test("GET /api/expenses filters by category without case sensitivity", async () => {
  await createExpense({ title: "Lunch", category: "Food" });
  await createExpense({ title: "Bus pass", category: "Travel" });
  await createExpense({ title: "Dinner", category: "food" });

  const response = await request(app).get("/api/expenses?category=FOOD");

  assert.equal(response.status, 200);
  assert.equal(response.body.expenses.length, 2);
  assert.ok(
    response.body.expenses.every(
      (expense) => expense.category.toLowerCase() === "food",
    ),
  );
});

test("GET /api/expenses/totals calculates the overall and category totals", async () => {
  await createExpense({ title: "Lunch", amount: 100.1, category: "Food" });
  await createExpense({ title: "Dinner", amount: 50.2, category: "food" });
  await createExpense({ title: "Bus", amount: 30, category: "Travel" });

  const response = await request(app).get("/api/expenses/totals");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    overall: 180.3,
    byCategory: {
      Food: 150.3,
      Travel: 30,
    },
  });
});

test("GET /api/expenses/totals filters the total by category", async () => {
  await createExpense({ amount: 125, category: "Food" });
  await createExpense({ amount: 75, category: "Travel" });

  const response = await request(app).get(
    "/api/expenses/totals?category=food",
  );

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    category: "food",
    total: 125,
  });
});

test("GET /api/expenses/search searches titles and categories", async () => {
  await createExpense({ title: "Coffee with friends", category: "Food" });
  await createExpense({ title: "Metro card", category: "Travel" });

  const response = await request(app).get("/api/expenses/search?q=coffee");

  assert.equal(response.status, 200);
  assert.equal(response.body.expenses.length, 1);
  assert.equal(response.body.expenses[0].title, "Coffee with friends");
});

test("DELETE /api/expenses/:id removes an existing expense", async () => {
  const createResponse = await createExpense();

  const deleteResponse = await request(app).delete(
    `/api/expenses/${createResponse.body.expense.id}`,
  );
  assert.equal(deleteResponse.status, 200);
  assert.equal(deleteResponse.body.message, "Expense deleted successfully");

  const listResponse = await request(app).get("/api/expenses");
  assert.deepEqual(listResponse.body.expenses, []);
});

test("DELETE /api/expenses/:id returns 404 for an unknown expense", async () => {
  const response = await request(app).delete("/api/expenses/does-not-exist");

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    success: false,
    message: "Expense not found",
  });
});
