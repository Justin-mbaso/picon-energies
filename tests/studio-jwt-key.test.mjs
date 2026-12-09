import assert from "node:assert/strict";
import { createSign, createVerify, generateKeyPairSync } from "node:crypto";
import test from "node:test";
import { GithubAppKeyError, parseGithubAppKey } from "../src/lib/studio/jwt-key.ts";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pkcs8 = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const pkcs1 = privateKey.export({ type: "pkcs1", format: "pem" }).toString();

for (const [label, pem] of [
  ["PKCS8 actual newlines", pkcs8],
  ["PKCS1 actual newlines", pkcs1],
  ["escaped newlines", pkcs8.replaceAll("\n", "\\n")],
  ["double-escaped newlines", pkcs8.replaceAll("\n", "\\\\n")],
  ["CRLF", pkcs8.replaceAll("\n", "\r\n")],
  ["escaped CRLF", pkcs8.replaceAll("\n", "\\r\\n")],
  ["BOM and surrounding whitespace", "\uFEFF \r\n" + pkcs8 + "\r\n "],
  ["matching outer double quotes", '"' + pkcs8 + '"'],
  ["matching outer single quotes", "'" + pkcs8 + "'"],
  ["flattened PKCS8 body", pkcs8.replaceAll("\n", "")],
  ["flattened PKCS1 body", pkcs1.replaceAll("\n", "")],
  ["base64-encoded complete PEM", Buffer.from(pkcs8).toString("base64")],
]) {
  test("RSA GitHub App JWT signs and verifies with " + label, () => {
    const input = Buffer.from('{"alg":"RS256","typ":"JWT"}').toString("base64url") + "." + Buffer.from('{"iss":"test"}').toString("base64url");
    const signer = createSign("RSA-SHA256"); signer.update(input); signer.end();
    const signature = signer.sign(parseGithubAppKey(pem)).toString("base64url");
    const verifier = createVerify("RSA-SHA256"); verifier.update(input); verifier.end();
    assert.equal(verifier.verify(publicKey, Buffer.from(signature, "base64url")), true);
  });
}

const { privateKey: ecKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
for (const [label, input, classification] of [
  ["empty", " ", "empty"],
  ["unsupported text", "not a private key", "unsupported_format"],
  ["truncated PEM", pkcs8.slice(0, -30), "truncated"],
  ["invalid material", pkcs8.replace("MII", "!II"), "invalid_key_material"],
  ["encrypted PKCS8", "-----BEGIN ENCRYPTED PRIVATE KEY-----\nAAAA\n-----END ENCRYPTED PRIVATE KEY-----", "encrypted"],
  ["encrypted PKCS1", "-----BEGIN RSA PRIVATE KEY-----\nProc-Type: 4,ENCRYPTED\nAAAA\n-----END RSA PRIVATE KEY-----", "encrypted"],
  ["EC PKCS8", ecKey.export({ type: "pkcs8", format: "pem" }).toString(), "non_rsa"],
]) {
  test("rejects " + label + " with safe classification", () => {
    assert.throws(() => parseGithubAppKey(input), (error) => {
      assert.ok(error instanceof GithubAppKeyError);
      assert.equal(error.keyFormat, classification);
      assert.doesNotMatch(error.message, /BEGIN|PRIVATE KEY|AAAA/);
      return true;
    });
  });
}
