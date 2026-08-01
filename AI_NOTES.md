# AI Usage Notes

## How I used AI

I used ChatGPT while building this assignment. I provided the context and technical
requirement to make a complete flow of system. I discussed with Chatgpt to ensure my
will work efficiently.

The AI helped me:

- turn the requirements into a small REST API structure;
- create a first draft of the Express routes, JSON repository, validation, and
  automated tests;
- identify edge cases such as invalid calendar dates, missing fields,
  case-insensitive category filtering, unknown IDs, and decimal totals;
- draft the README and example `curl` commands.

The initial code scaffold and much of the first-pass implementation were
AI-generated. My responsibility was choosing the API behavior, reviewing every
file, running the application and tests, and making sure I could explain the
solution.

## What I validated or changed

I kept JSON-file storage because the assignment explicitly says that a database
is not required. I used server-generated UUIDs rather than accepting arbitrary
IDs from clients, and I kept the routes under `/api/expenses` for consistency.
I also requested ES6 module syntax, so the CommonJS `require` and
`module.exports` statements were converted to `import` and `export`, and
`"type": "module"` was added to `package.json`.

 
I asked the AI to simplify this project to use the same understandable pattern:
named controller exports, one route file, direct `try/catch` blocks, inline
validation, explanatory comments, and `{ success, message }` responses. I kept
the required `src/` and `tests/` directories even though the reference project
has its entry file at the repository root.

I validated the result by running `npm test`. The test suite covers:

- creating and persisting an expense;
- rejecting invalid input, including an impossible date;
- viewing all expenses and filtering categories without case sensitivity;
- calculating the overall total and grouping category totals without case
  sensitivity;
- searching by expense title;
- deleting an expense and handling an unknown ID;
- checking the health endpoint.

During validation, the first test command targeted the `tests` directory
directly. It did not work with the Node.js version I tested, so I changed the
script to explicitly run `tests/*.test.js` and reran the complete suite.

I also checked that tests use temporary data files, so the real JSON file is not
changed by the test run. Money is summed as integer paise/cents to avoid values
such as `0.1 + 0.2` producing an inaccurate displayed total.

## Suggestions I did not use

- I did not add a database because it was outside the requested scope and would
  add setup work for the reviewer.
- I did not add authentication because this is a personal-expense API exercise,
  and authentication was not requested.
- I did not add Swagger or Docker. The instructions allow at most one optional
  bonus, so I selected expense search and kept the submission focused.
- I did not let clients provide an `id`, because server-generated UUIDs prevent
  accidental duplicate IDs.

Before submission, I read the generated code and documentation so that these
notes accurately describe my own review and understanding of the project.
