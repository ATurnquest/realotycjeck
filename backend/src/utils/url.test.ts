import assert from "node:assert/strict";
import test from "node:test";

import { requirePublicHttpUrl } from "./url.js";

test("public URL validation rejects local and private extraction targets", () => {
  for (const value of [
    "http://localhost/admin",
    "http://127.0.0.1/",
    "http://192.168.1.2/",
    "http://[::1]/",
    "file:///etc/passwd",
  ]) {
    assert.throws(() => requirePublicHttpUrl(value), { code: "VALIDATION_ERROR" });
  }
  assert.equal(requirePublicHttpUrl("https://example.com/report").hostname, "example.com");
});
