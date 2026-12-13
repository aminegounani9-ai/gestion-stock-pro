const FUNCTIONS = {
  abs: (x) => Math.abs(x),
  ceil: (x) => Math.ceil(x),
  floor: (x) => Math.floor(x),
  round: (x) => Math.round(x),
  sqrt: (x) => Math.sqrt(x),
  min: (...xs) => Math.min(...xs),
  max: (...xs) => Math.max(...xs),
};

export function evaluateSafeFormula(expression, values = {}) {
  const source = String(expression || "").trim();
  if (!source || source.length > 500) throw new Error("Formula is empty or too long.");
  const tokens = [];
  const pattern = /\s*(?:(\d+(?:\.\d+)?)|([a-zA-Z_][a-zA-Z0-9_]*)|([()+\-*/%^,]))/gy;
  let cursor = 0;
  while (cursor < source.length) {
    if (source.slice(cursor).trim() === "") break;
    pattern.lastIndex = cursor;
    const match = pattern.exec(source);
    if (!match) throw new Error("Invalid formula token at position " + cursor + ".");
    tokens.push(match[1] ? { type: "number", value: Number(match[1]) } :
      match[2] ? { type: "identifier", value: match[2] } :
      { type: "symbol", value: match[3] });
    cursor = pattern.lastIndex;
  }
  let index = 0;
  const peek = () => tokens[index];
  const take = (value) => {
    if (peek()?.value === value) { index += 1; return true; }
    return false;
  };
  const finite = (value) => {
    if (!Number.isFinite(value)) throw new Error("Formula produced a non-finite result.");
    return value;
  };
  const expressionValue = () => {
    let value = term();
    while (peek()?.value === "+" || peek()?.value === "-") {
      const op = tokens[index++].value;
      const right = term();
      value = finite(op === "+" ? value + right : value - right);
    }
    return value;
  };
  const term = () => {
    let value = power();
    while (["*", "/", "%"].includes(peek()?.value)) {
      const op = tokens[index++].value;
      const right = power();
      if ((op === "/" || op === "%") && right === 0) throw new Error("Division by zero in formula.");
      value = finite(op === "*" ? value * right : op === "/" ? value / right : value % right);
    }
    return value;
  };
  const power = () => {
    const left = unary();
    if (take("^")) return finite(left ** power());
    return left;
  };
  const unary = () => {
    if (take("+")) return unary();
    if (take("-")) return -unary();
    return primary();
  };
  const primary = () => {
    const token = peek();
    if (!token) throw new Error("Unexpected end of formula.");
    if (token.type === "number") { index += 1; return token.value; }
    if (take("(")) {
      const value = expressionValue();
      if (!take(")")) throw new Error("Missing closing parenthesis.");
      return value;
    }
    if (token.type === "identifier") {
      index += 1;
      const name = token.value;
      if (take("(")) {
        const fn = FUNCTIONS[name];
        if (!fn) throw new Error("Unsupported formula function: " + name);
        const args = [];
        if (!take(")")) {
          do { args.push(expressionValue()); } while (take(","));
          if (!take(")")) throw new Error("Missing closing parenthesis in function call.");
        }
        if ((name === "abs" || name === "ceil" || name === "floor" || name === "round" || name === "sqrt") && args.length !== 1) throw new Error(name + " expects one argument.");
        if ((name === "min" || name === "max") && args.length < 1) throw new Error(name + " expects at least one argument.");
        return finite(fn(...args));
      }
      if (!Object.prototype.hasOwnProperty.call(values, name)) throw new Error("Unknown formula field: " + name);
      const value = Number(values[name]);
      if (!Number.isFinite(value)) throw new Error("Formula field is not numeric: " + name);
      return value;
    }
    throw new Error("Unexpected token in formula.");
  };
  const result = expressionValue();
  if (index !== tokens.length) throw new Error("Unexpected token after formula.");
  return finite(result);
}

export function validateSafeFormula(expression, fieldNames = []) {
  const values = Object.fromEntries(fieldNames.map((name) => [name, 1]));
  evaluateSafeFormula(expression, values);
  return true;
}
