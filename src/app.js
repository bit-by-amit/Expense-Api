import express from "express";
import { fileURLToPath } from "node:url";
import expenseRouter from "./routes/expense.routes.js";

const defaultDataFilePath = fileURLToPath(
    new URL("./data/expenses.json", import.meta.url)
);

// createApp lets the tests use a separate temporary JSON file.
export const createApp = (dataFilePath = defaultDataFilePath) => {
    const app = express();

    // Middleware to read JSON request bodies.
    app.use(express.json());

    // Store the JSON file path so controllers can use it.
    app.locals.dataFilePath = dataFilePath;

    app.get("/health", (req, res) => {
        return res.status(200).json({
            success: true,
            message: "API is running"
        });
    });

    // Expense routes.
    app.use("/api/expenses", expenseRouter);

    // Handle an unknown route.
    app.use((req, res) => {
        return res.status(404).json({
            success: false,
            message: "Route not found"
        });
    });

    // Handle invalid JSON request bodies.
    app.use((error, req, res, next) => {
        if (error instanceof SyntaxError && error.status === 400) {
            return res.status(400).json({
                success: false,
                message: "Request body contains invalid JSON"
            });
        }

        next(error);
    });

    return app;
};

const app = createApp();

export default app;
