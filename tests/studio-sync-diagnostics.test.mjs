import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { syncFailureDiagnostic } from "../src/lib/studio/sync-diagnostics.ts";

test("sync diagnostics identify a JWT signing failure without exposing the exception", () => {
  const diagnostic = syncFailureDiagnostic(new Error("private key and token must never appear"), "jwt_sign", "request-1");
  assert.deepEqual(diagnostic, { requestId: "request-1", stage: "jwt_sign", errorClass: "Error", category: "crypto" });
  assert.doesNotMatch(JSON.stringify(diagnostic), /private key and token must never appear/);
});

test("private-key parsing reports only a safe Node error code", () => {
  const failure = Object.assign(new Error("secret key contents"), { code: "ERR_OSSL_UNSUPPORTED" });
  const diagnostic = syncFailureDiagnostic(failure, "private_key_parse", "request-5");
  assert.deepEqual(diagnostic, { requestId: "request-5", stage: "private_key_parse", errorClass: "Error", category: "crypto", nodeCode: "ERR_OSSL_UNSUPPORTED" });
  assert.doesNotMatch(JSON.stringify(diagnostic), /secret key contents/);
  assert.equal("nodeCode" in syncFailureDiagnostic(Object.assign(new Error("secret"), { code: "secret-value" }), "jwt_sign", "request-6"), false);
});

test("sync diagnostics distinguish category parsing and handled GitHub failures", () => {
  assert.deepEqual(syncFailureDiagnostic(new SyntaxError("sensitive category body"), "category_blobs", "request-2"), {
    requestId: "request-2", stage: "category_blobs", errorClass: "SyntaxError", category: "invalid_data",
  });
  const handled = Object.assign(new Error("GitHub response body"), { status: 502, code: "github_request_failed" });
  assert.equal(syncFailureDiagnostic(handled, "branch_ref", "request-3").category, "handled");
  assert.equal(syncFailureDiagnostic(handled, "branch_ref", "request-3").errorClass, "StudioError");
  const missing = Object.assign(new Error("configuration value"), { status: 503, code: "github_not_configured" });
  assert.equal(syncFailureDiagnostic(missing, "jwt_sign", "request-5").category, "configuration");
  assert.equal(syncFailureDiagnostic("unexpected value", "response_assembly", "request-4").errorClass, "NonError");
});

test("the authenticated GET path marks each read stage and keeps POST diagnostics unchanged", () => {
  const route = readFileSync(new URL("../src/app/api/studio/content/route.ts", import.meta.url), "utf8");
  const github = readFileSync(new URL("../src/lib/studio/github.ts", import.meta.url), "utf8");
  assert.match(route, /if \(!await currentEditor\(\)\) return NextResponse\.json\(\{ error: "unauthorized" \}/);
  assert.match(route, /authenticated \? \{ requestId, stage,/);
  assert.match(route, /const listing = await listContent\(token, markStage\)/);
  assert.match(route, /markStage\("response_assembly"\)/);
  assert.match(route, /catch \(error\) \{ return failure\(error\); \}/);
  for (const stage of ["jwt_sign", "installation_token", "branch_ref", "commit", "tree", "article_blobs", "category_blobs"]) {
    assert.match(github, new RegExp(`markStage\\?\\.\\("${stage}"\\)`));
  }
});

test("authenticated sync diagnostics allowlist key format and Node code", () => {
  const failure = Object.assign(new Error("secret key material"), { keyFormat: "invalid_key_material", nodeCode: "ERR_OSSL_UNSUPPORTED" });
  const diagnostic = syncFailureDiagnostic(failure, "private_key_parse", "request-7");
  assert.equal(diagnostic.keyFormat, "invalid_key_material");
  assert.equal(diagnostic.nodeCode, "ERR_OSSL_UNSUPPORTED");
  assert.doesNotMatch(JSON.stringify(diagnostic), /secret key material/);
  const unsafe = Object.assign(new Error("secret"), { keyFormat: "secret-value", nodeCode: "secret-value" });
  const rejected = syncFailureDiagnostic(unsafe, "private_key_parse", "request-8");
  assert.equal("keyFormat" in rejected, false);
  assert.equal("nodeCode" in rejected, false);
});
