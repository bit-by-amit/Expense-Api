import fs from "node:fs";
import path from "node:path";

// Read all expenses from the JSON file.
export const readExpenses = (filePath) => {
    const directoryPath = path.dirname(filePath);

    if (!fs.existsSync(directoryPath)) {
        fs.mkdirSync(directoryPath, { recursive: true });
    }

    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, "[]", "utf-8");
    }

    const data = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(data);
};

// Save all expenses in the JSON file.
export const writeExpenses = (filePath, expenses) => {
    fs.writeFileSync(
        filePath,
        JSON.stringify(expenses, null, 2),
        "utf-8"
    );
};
