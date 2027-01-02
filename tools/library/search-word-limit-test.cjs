const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
// Load only the pure functions from actual source; no browser, network or books.
const source = fs.readFileSync(path.join(__dirname, "../../apps/web/src/library/search.ts"),"utf8");
const plain = source.match(/^export const plain = (.*);$/m)[1].replace("(s: string): string","(s)");
const words = source.match(/^export const words = (.*);$/m)[1].replace("(q: string): string[]","(q)");
const tokenize = Function("const plain = "+plain+"; return "+words)();
const terms = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda";
assert.deepEqual(tokenize(terms),terms.split(" ").slice(0,10));
assert.deepEqual(tokenize("alpha beta alpha a gamma"),["alpha","beta","gamma"]);
assert.equal(tokenize("Teachings of Lord Kapila, the Son of Devahūti").at(-1),"devahuti");
assert.equal(tokenize("The Bhagavat: Its Philosophy, Its Ethics and Its Theology").at(-1),"theology");
assert.deepEqual(tokenize("Чай Чай йога Kṛṣṇa"),["чай","йога","krsna"]);
console.log("5/5 query token controls");
