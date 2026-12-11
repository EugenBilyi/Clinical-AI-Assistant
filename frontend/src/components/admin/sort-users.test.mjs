import assert from "node:assert/strict";
import test from "node:test";

import { sortUsers } from "./sort-users.ts";

const users = [
  { first_name: "Zuzana", last_name: "A", display_name: "Žofia", email: "z@example.com", role_code: "registrar", is_active: false },
  { first_name: "Ján", last_name: "Baláž", display_name: null, email: "b@example.com", role_code: "doctor", is_active: true },
  { first_name: "Adam", last_name: "A", display_name: null, email: "a@example.com", role_code: "administrator", is_active: true },
];
const collator = new Intl.Collator("sk", { sensitivity: "base", numeric: true });
const roles = { registrar: "Registrácia", doctor: "Lekár", administrator: "Administrátor" };
const emails = (items) => items.map((item) => item.email);

test("sorts displayed names in both directions without changing the input", () => {
  assert.deepEqual(emails(sortUsers(users, "name", "asc", collator, roles)), [
    "a@example.com", "b@example.com", "z@example.com",
  ]);
  assert.deepEqual(emails(sortUsers(users, "name", "desc", collator, roles)), [
    "b@example.com", "a@example.com", "z@example.com",
  ]);
  assert.deepEqual(emails(users), ["z@example.com", "b@example.com", "a@example.com"]);
  assert.deepEqual(emails(sortUsers(users, null, "asc", collator, roles)), [
    "b@example.com", "a@example.com", "z@example.com",
  ]);
});

test("keeps inactive users last except when sorting status descending", () => {
  assert.deepEqual(emails(sortUsers(users, "role", "asc", collator, roles)), [
    "a@example.com", "b@example.com", "z@example.com",
  ]);
  assert.deepEqual(emails(sortUsers(users, "role", "desc", collator, roles)), [
    "b@example.com", "a@example.com", "z@example.com",
  ]);
  assert.deepEqual(emails(sortUsers(users, "status", "asc", collator, roles)), [
    "a@example.com", "b@example.com", "z@example.com",
  ]);
  assert.deepEqual(emails(sortUsers(users, "status", "desc", collator, roles)), [
    "z@example.com", "a@example.com", "b@example.com",
  ]);
});
