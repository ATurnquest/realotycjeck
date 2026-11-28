import assert from "node:assert/strict";
import test from "node:test";

import { AppError } from "./app-error.js";
import { toPublicError } from "./normalize-error.js";

test("toPublicError exposes an operational error", () => {
  const result = toPublicError(
    new AppError({
      code: "VALIDATION_ERROR",
      message: "Invalid input",
      statusCode: 400,
      details: { field: "topic" },
    }),
  );

  assert.deepEqual(result, {
    error: {
      code: "VALIDATION_ERROR",
      message: "Invalid input",
      details: { field: "topic" },
    },
  });
});

test("toPublicError hides unexpected error details", () => {
  assert.deepEqual(toPublicError(new Error("secret provider response")), {
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  });
});
