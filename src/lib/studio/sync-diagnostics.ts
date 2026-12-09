export type SyncStage =
  | "session"
  | "private_key_parse"
  | "jwt_sign"
  | "installation_token"
  | "branch_ref"
  | "commit"
  | "tree"
  | "article_blobs"
  | "category_blobs"
  | "response_assembly";

export function syncFailureDiagnostic(error: unknown, stage: SyncStage, requestId: string) {
  const handled = error instanceof Error && "status" in error && typeof error.status === "number" && "code" in error;
  const errorClass = handled ? "StudioError"
    : error instanceof SyntaxError ? "SyntaxError"
    : error instanceof TypeError ? "TypeError"
    : error instanceof Error ? "Error" : "NonError";
  const category = handled && error.status === 503 ? "configuration"
    : stage === "private_key_parse" || stage === "jwt_sign" ? "crypto"
    : error instanceof SyntaxError ? "invalid_data"
    : handled ? "handled"
    : "unexpected";
  const rawCode = error instanceof Error && "nodeCode" in error ? error.nodeCode : error instanceof Error && "code" in error ? error.code : undefined;
  const nodeCode = typeof rawCode === "string" && /^ERR_[A-Z0-9_]{1,80}$/.test(rawCode) ? rawCode : undefined;
  const rawFormat = error instanceof Error && "keyFormat" in error ? error.keyFormat : undefined;
  const keyFormat = typeof rawFormat === "string" && ["empty", "encrypted", "unsupported_format", "truncated", "invalid_key_material", "non_rsa"].includes(rawFormat) ? rawFormat : undefined;
  return { requestId, stage, errorClass, category, ...(nodeCode && { nodeCode }), ...(keyFormat && { keyFormat }) };
}
