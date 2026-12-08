import assert from "node:assert/strict";
import { createSign, createVerify, generateKeyPairSync } from "node:crypto";
import test from "node:test";
import { parseGithubAppKey } from "../src/lib/studio/jwt-key.ts";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pkcs8 = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const pkcs1 = privateKey.export({ type: "pkcs1", format: "pem" }).toString();

for (const [label, pem] of [
  ["PKCS8 actual newlines", pkcs8],
  ["PKCS1 actual newlines", pkcs1],
  ["escaped newlines", pkcs8.replaceAll("\n", "\\n")],
  ["CRLF", pkcs8.replaceAll("\n", "\r\n")],
  ["escaped CRLF", pkcs8.replaceAll("\n", "\\r\\n")],
  ["BOM and surrounding whitespace", `\uFEFF \r\n${pkcs8}\r\n `],
]) {
  test(`RSA GitHub App JWT signs and verifies with ${label}`, () => {
    const input = `${Buffer.from('{"alg":"RS256","typ":"JWT"}').toString("base64url")}.${Buffer.from('{"iss":"test"}').toString("base64url")}`;
    const signer = createSign("RSA-SHA256"); signer.update(input); signer.end();
    const signature = signer.sign(parseGithubAppKey(pem)).toString("base64url");
    const verifier = createVerify("RSA-SHA256"); verifier.update(input); verifier.end();
    assert.equal(verifier.verify(publicKey, Buffer.from(signature, "base64url")), true);
  });
}

test("invalid PEM is rejected before JWT signing", () => {
  assert.throws(() => parseGithubAppKey("not a private key"));
});
