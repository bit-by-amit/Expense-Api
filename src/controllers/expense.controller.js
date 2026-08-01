import { randomUUID } from "node:crypto";
import { readExpenses, writeExpenses } from "../utils/file.utils.js";

// Check whether the date is a real date in YYYY-MM-DD format.
const isValidDate = (date) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));

    return parsedDate.getUTCFullYear() === year &&
        parsedDate.getUTCMonth() === month - 1 &&
        parsedDate.getUTCDate() === day;
};

// Validate the expense details received from the client.
const validateExpense = (title, amount, category, date) => {
    const errors = [];

    if (typeof title !== "string" || !title.trim()) {
        errors.push("title is required and must be a non-empty string");
    } else if (title.trim().length > 120) {
        errors.push("title must not exceed 120 characters");
    }

    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        errors.push("amount is required and must be a positive number");
    }

    if (typeof category !== "string" || !category.trim()) {
        errors.push("category is required and must be a non-empty string");
    } else if (category.trim().length > 60) {
        errors.push("category must not exceed 60 characters");
    }

    if (!isValidDate(date)) {
        errors.push("date is required and must be a valid date in YYYY-MM-DD format");
    }

    return errors;
};

// Add a new expense.
export const addExpense = (req, res) => {
    try {
        // Fetch expense details from the client.
        const { title, amount, category, date } = req.body;

        // Validate the details.
        const errors = validateExpense(title, amount, category, date);

        if (errors.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors
            });
        }

        const expenses = readExpenses(req.app.locals.dataFilePath);

        const newExpense = {
            id: randomUUID(),
            title: title.trim(),
            amount: Math.round(amount * 100) / 100,
            category: category.trim(),
            date
        };

        expenses.push(newExpense);
        writeExpenses(req.app.locals.dataFilePath, expenses);

        return res.status(201).json({
            success: true,
            message: "Expense added successfully",
            expense: newExpense
        });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// View all expenses or filter them by category.
export const getExpenses = (req, res) => {
    try {
        const { category } = req.query;
        let expenses = readExpenses(req.app.locals.dataFilePath);

        if (category) {
            expenses = expenses.filter((expense) =>
                expense.category.toLowerCase() === category.trim().toLowerCase()
            );
        }

        return res.status(200).json({
            success: true,
            count: expenses.length,
            expenses
        });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Calculate the overall total and category-wise totals.
export const getExpenseTotals = (req, res) => {
    try {
        const { category } = req.query;
        let expenses = readExpenses(req.app.locals.dataFilePath);

        // Return the total of one category when category is provided.
        if (category) {
            expenses = expenses.filter((expense) =>
                expense.category.toLowerCase() === category.trim().toLowerCase()
            );

            const totalInPaise = expenses.reduce(
                (total, expense) => total + Math.round(expense.amount * 100),
                0
            );

            return res.status(200).json({
                success: true,
                category,
                total: totalInPaise / 100
            });
        }

        let overallInPaise = 0;
        const categoryTotalsInPaise = {};

        expenses.forEach((expense) => {
            const amountInPaise = Math.round(expense.amount * 100);
            const savedCategory = Object.keys(categoryTotalsInPaise).find(
                (name) => name.toLowerCase() === expense.category.toLowerCase()
            );
            const categoryName = savedCategory || expense.category;

            overallInPaise += amountInPaise;
            categoryTotalsInPaise[categoryName] =
                (categoryTotalsInPaise[categoryName] || 0) + amountInPaise;
        });

        const byCategory = {};

        Object.entries(categoryTotalsInPaise).forEach(([name, amountInPaise]) => {
            byCategory[name] = amountInPaise / 100;
        });

        return res.status(200).json({
            success: true,
            overall: overallInPaise / 100,
            byCategory
        });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Search expenses by title or category.
export const searchExpenses = (req, res) => {

    try {
        const { q } = req.query;

        if (!q || !q.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a search term"
            });
        }

        const searchTerm = q.trim().toLowerCase();
        const expenses = readExpenses(req.app.locals.dataFilePath).filter(
            (expense) =>
                expense.title.toLowerCase().includes(searchTerm) ||
                expense.category.toLowerCase().includes(searchTerm)
        );

        return res.status(200).json({
            success: true,
            count: expenses.length,
            expenses
        });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// Delete an expense using its ID.
export const deleteExpense = (req, res) => {
    try {
        const { id } = req.params;
        const expenses = readExpenses(req.app.locals.dataFilePath);
        const expenseIndex = expenses.findIndex((expense) => expense.id === id);

        if (expenseIndex === -1) {
            return res.status(404).json({
                success: false,
                message: "Expense not found"
            });
        }

        expenses.splice(expenseIndex, 1);
        writeExpenses(req.app.locals.dataFilePath, expenses);

        return res.status(200).json({
            success: true,
            message: "Expense deleted successfully"
        });
    } catch (error) {
        console.log("Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
