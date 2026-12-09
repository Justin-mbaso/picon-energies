import { createPrivateKey, type KeyObject } from "node:crypto";

export type KeyFormatClassification = "empty" | "encrypted" | "unsupported_format" | "truncated" | "invalid_key_material" | "non_rsa";

export class GithubAppKeyError extends Error {
  readonly keyFormat: KeyFormatClassification;
  readonly nodeCode?: string;
  constructor(keyFormat: KeyFormatClassification, nodeCode?: string) {
    super("GitHub App private key cannot be used");
    this.keyFormat = keyFormat;
    this.nodeCode = nodeCode;
    this.name = "GithubAppKeyError";
  }
}

const privateKeyHeader = /^-----BEGIN (RSA )?PRIVATE KEY-----/;
const base64Value = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

function normalizePem(value: string): string {
  let pem = value.replace(/^\uFEFF/, "").trim().replace(/^\uFEFF/, "").trim();
  if ((pem.startsWith('"') && pem.endsWith('"')) || (pem.startsWith("'") && pem.endsWith("'"))) {
    pem = pem.slice(1, -1).trim().replace(/^\uFEFF/, "").trim();
  }

  // Accept a base64-encoded complete PEM, never an unlabelled DER key.
  if (!pem.startsWith("-----BEGIN ") && base64Value.test(pem)) {
    const decoded = Buffer.from(pem, "base64").toString("utf8");
    if (decoded.replace(/^\uFEFF/, "").trimStart().startsWith("-----BEGIN ")) {
      pem = decoded.replace(/^\uFEFF/, "").trim().replace(/^\uFEFF/, "").trim();
    }
  }

  for (let i = 0; i < 3; i += 1) {
    const next = pem.replace(/\\\\/g, "\\").replace(/\\r\\n|\\n|\\r/g, "\n");
    if (next === pem) break;
    pem = next;
  }
  pem = pem.replace(/\r\n?/g, "\n").trim();
  if (!pem) throw new GithubAppKeyError("empty");
  if (/^-----BEGIN ENCRYPTED PRIVATE KEY-----/.test(pem) || /(?:^|\n)Proc-Type:\s*4,ENCRYPTED(?:\n|$)/.test(pem)) {
    throw new GithubAppKeyError("encrypted");
  }
  if (!privateKeyHeader.test(pem)) throw new GithubAppKeyError("unsupported_format");

  const label = pem.startsWith("-----BEGIN RSA PRIVATE KEY-----") ? "RSA PRIVATE KEY" : "PRIVATE KEY";
  const header = `-----BEGIN ${label}-----`;
  const footer = `-----END ${label}-----`;
  if (!pem.endsWith(footer)) throw new GithubAppKeyError("truncated");
  const body = pem.slice(header.length, -footer.length).replace(/\s/g, "");
  if (!body || !base64Value.test(body)) throw new GithubAppKeyError("invalid_key_material");
  const lines = body.match(/.{1,64}/g);
  if (!lines) throw new GithubAppKeyError("invalid_key_material");
  return `${header}\n${lines.join("\n")}\n${footer}\n`;
}

export function parseGithubAppKey(value: string): KeyObject {
  const pem = normalizePem(value);
  let key: KeyObject;
  try {
    key = createPrivateKey(pem);
  } catch (error) {
    const code = error instanceof Error && "code" in error && typeof error.code === "string" ? error.code : undefined;
    throw new GithubAppKeyError("invalid_key_material", code);
  }
  if (key.asymmetricKeyType !== "rsa") throw new GithubAppKeyError("non_rsa");
  return key;
}
