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
    testDirectory = fs.mkdtempSync(
        path.join(os.tmpdir(), "expense-api-test-")
    );

    const dataFilePath = path.join(testDirectory, "expenses.json");
    app = createApp(dataFilePath);
});

test.afterEach(() => {
    fs.rmSync(testDirectory, {
        recursive: true,
        force: true
    });
});

// Helper function to create an expense.
async function createExpense(overrides = {}) {
    return request(app)
        .post("/api/expenses/addExpense")
        .send({
            title: "Lunch",
            amount: 250.5,
            category: "Food",
            date: "2026-08-01",
            ...overrides
        });
}

// Health API test.
test("GET /health reports that the API is running", async () => {
    const response = await request(app).get("/health");

    assert.equal(response.status, 200);

    assert.deepEqual(response.body, {
        success: true,
        message: "API is running"
    });
});

// Add expense API test.
test("POST /api/expenses/addExpense creates an expense", async () => {
    const createResponse = await createExpense();

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.success, true);

    assert.match(
        createResponse.body.expense.id,
        /^[0-9a-f-]{36}$/
    );

    assert.equal(
        createResponse.body.expense.title,
        "Lunch"
    );

    // Confirm that the expense was saved.
    const listResponse = await request(app)
        .get("/api/expenses/getExpenses");

    assert.equal(listResponse.status, 200);
    assert.equal(listResponse.body.expenses.length, 1);

    assert.deepEqual(
        listResponse.body.expenses[0],
        createResponse.body.expense
    );
});

// Invalid expense test.
test("POST /api/expenses/addExpense rejects invalid fields", async () => {
    const response = await request(app)
        .post("/api/expenses/addExpense")
        .send({
            title: " ",
            amount: -5,
            category: "",
            date: "2026-02-30"
        });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Validation failed");
    assert.equal(response.body.errors.length, 4);
});

// View all expenses test.
test("GET /api/expenses/getExpenses returns all expenses", async () => {
    await createExpense({
        title: "Lunch",
        category: "Food"
    });

    await createExpense({
        title: "Bus pass",
        category: "Travel"
    });

    const response = await request(app)
        .get("/api/expenses/getExpenses");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.expenses.length, 2);
});

// Filter expenses by category test.
test("GET /api/expenses/getExpenses filters by category", async () => {
    await createExpense({
        title: "Lunch",
        category: "Food"
    });

    await createExpense({
        title: "Bus pass",
        category: "Travel"
    });

    await createExpense({
        title: "Dinner",
        category: "food"
    });

    const response = await request(app)
        .get("/api/expenses/getExpenses?category=FOOD");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.expenses.length, 2);

    assert.ok(
        response.body.expenses.every(
            (expense) =>
                expense.category.toLowerCase() === "food"
        )
    );
});

// Overall and category totals test.
test("GET /api/expenses/totals calculates expense totals", async () => {
    await createExpense({
        title: "Lunch",
        amount: 100.1,
        category: "Food"
    });

    await createExpense({
        title: "Dinner",
        amount: 50.2,
        category: "food"
    });

    await createExpense({
        title: "Bus",
        amount: 30,
        category: "Travel"
    });

    const response = await request(app)
        .get("/api/expenses/totals");

    assert.equal(response.status, 200);

    assert.deepEqual(response.body, {
        success: true,
        overall: 180.3,
        byCategory: {
            Food: 150.3,
            Travel: 30
        }
    });
});

// Total for one category test.
test("GET /api/expenses/totals filters total by category", async () => {
    await createExpense({
        amount: 125,
        category: "Food"
    });

    await createExpense({
        amount: 75,
        category: "Travel"
    });

    const response = await request(app)
        .get("/api/expenses/totals?category=food");

    assert.equal(response.status, 200);

    assert.deepEqual(response.body, {
        success: true,
        category: "food",
        total: 125
    });
});

// Search expenses test.
test("GET /api/expenses/search searches expenses", async () => {
    await createExpense({
        title: "Coffee with friends",
        category: "Food"
    });

    await createExpense({
        title: "Metro card",
        category: "Travel"
    });

    const response = await request(app)
        .get("/api/expenses/search?q=coffee");

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.expenses.length, 1);

    assert.equal(
        response.body.expenses[0].title,
        "Coffee with friends"
    );
});

// Delete expense test.
test("DELETE /api/expenses/:id deletes an expense", async () => {
    const createResponse = await createExpense();
    const expenseId = createResponse.body.expense.id;

    const deleteResponse = await request(app)
        .delete(`/api/expenses/${expenseId}`);

    assert.equal(deleteResponse.status, 200);
    assert.equal(deleteResponse.body.success, true);

    assert.equal(
        deleteResponse.body.message,
        "Expense deleted successfully"
    );

    // Confirm that the expense was removed.
    const listResponse = await request(app)
        .get("/api/expenses/getExpenses");

    assert.deepEqual(listResponse.body.expenses, []);
});

// Unknown expense ID test.
test("DELETE /api/expenses/:id returns 404 for unknown ID", async () => {
    const response = await request(app)
        .delete("/api/expenses/does-not-exist");

    assert.equal(response.status, 404);

    assert.deepEqual(response.body, {
        success: false,
        message: "Expense not found"
    });
});