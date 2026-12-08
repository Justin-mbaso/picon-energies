import { createPrivateKey, type KeyObject } from "node:crypto";

export function parseGithubAppKey(value: string): KeyObject {
  const pem = value.replace(/^\uFEFF/, "").trim()
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/\r\n?/g, "\n");
  const key = createPrivateKey(pem);
  if (key.asymmetricKeyType !== "rsa") throw new TypeError("GitHub App key must be RSA");
  return key;
}
