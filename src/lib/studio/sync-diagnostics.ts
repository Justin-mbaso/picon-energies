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
  const nodeCode = error instanceof Error && "code" in error && typeof error.code === "string" && /^ERR_[A-Z0-9_]{1,80}$/.test(error.code) ? error.code : undefined;
  return { requestId, stage, errorClass, category, ...(nodeCode && { nodeCode }) };
}
