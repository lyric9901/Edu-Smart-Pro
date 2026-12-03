import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  checkRateLimit,
  createAdminSessionToken,
  escapeLikePattern,
  isBcryptHash,
  timingSafeEqualStr,
  verifyAdminSessionToken,
} from "./security";

describe("security helpers", () => {
  it("escapes LIKE/ILIKE wildcard characters", () => {
    assert.equal(escapeLikePattern("admin%"), "admin\\%");
    assert.equal(escapeLikePattern("user_1"), "user\\_1");
    assert.equal(escapeLikePattern("a\\b%c_d"), "a\\\\b\\%c\\_d");
    assert.equal(escapeLikePattern("rahul"), "rahul");
  });

  it("detects bcrypt hashes across $2a$, $2b$, $2y$", () => {
    assert.equal(isBcryptHash("$2a$12$abcdef"), true);
    assert.equal(isBcryptHash("$2b$12$abcdef"), true);
    assert.equal(isBcryptHash("$2y$12$abcdef"), true);
    assert.equal(isBcryptHash("plaintext123"), false);
  });

  it("compares strings in constant time", () => {
    assert.equal(timingSafeEqualStr("secret", "secret"), true);
    assert.equal(timingSafeEqualStr("secret", "secreX"), false);
    assert.equal(timingSafeEqualStr("short", "muchlonger"), false);
  });

  it("signs and verifies admin session tokens", () => {
    const token = createAdminSessionToken({
      username: "alice",
      institutionCode: "EDU1234",
      role: "admin",
    });
    const verified = verifyAdminSessionToken(token);
    assert.ok(verified);
    assert.equal(verified?.username, "alice");
    assert.equal(verified?.institutionCode, "EDU1234");
    assert.equal(verifyAdminSessionToken(token + "x"), null);
  });

  it("enforces rate limit window", () => {
    const key = `test-rl-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);
  });
});
