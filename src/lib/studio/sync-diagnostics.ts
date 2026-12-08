export type SyncStage =
  | "session"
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
    : stage === "jwt_sign" ? "crypto"
    : error instanceof SyntaxError ? "invalid_data"
    : handled ? "handled"
    : "unexpected";
  return { requestId, stage, errorClass, category };
}
