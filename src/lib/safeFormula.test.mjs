import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSafeFormula, validateSafeFormula } from "./safeFormula.mjs";

test("evaluates arithmetic with field references and precedence", () => {
  assert.equal(evaluateSafeFormula("quantity * unit_price + 2", { quantity: 3, unit_price: 4 }), 14);
});
test("supports parentheses, powers and whitelisted functions", () => {
  assert.equal(evaluateSafeFormula("round(sqrt(81) + max(2, 3)^2)"), 18);
});
test("rejects unknown fields, code execution, and division by zero", () => {
  assert.throws(() => evaluateSafeFormula("secret + 1", {}), /Unknown formula field/);
  assert.throws(() => evaluateSafeFormula("globalThis.process.exit()"), /Unsupported formula function|Invalid formula token/);
  assert.throws(() => evaluateSafeFormula("5 / (2 - 2)"), /Division by zero/);
});
test("validates formula syntax with declared field identifiers", () => {
  assert.equal(validateSafeFormula("qty * price", ["qty", "price"]), true);
  assert.throws(() => validateSafeFormula("qty ** price", ["qty", "price"]));
});
