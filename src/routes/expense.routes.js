import express from "express";
import {
    addExpense,
    deleteExpense,
    getExpenses,
    getExpenseTotals,
    searchExpenses
} from "../controllers/expense.controller.js";

const router = express.Router();

// Add an expense.
router.post("/addExpense", addExpense);

// View all expenses or filter them by category.
router.get("/getExpenses", getExpenses);

// Calculate total expenses.
router.get("/totals", getExpenseTotals);

// Search expenses (optional bonus).
router.get("/search", searchExpenses);

// Delete an expense.
router.delete("/:id", deleteExpense);

export default router;
