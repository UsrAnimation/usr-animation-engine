import {
  validateProject,
  type ProjectDocument,
  type ProjectValidationResult,
  type ValidationIssue,
} from "./project.js";

export type ProjectSerializationResult =
  | { readonly valid: true; readonly json: string; readonly issues: readonly [] }
  | { readonly valid: false; readonly issues: readonly ValidationIssue[] };

/**
 * Parse and validate project JSON at the system boundary.
 * Invalid JSON and structurally invalid projects are returned as issues;
 * callers do not need to catch parser exceptions.
 */
export function parseProjectJson(json: string): ProjectValidationResult {
  let input: unknown;

  try {
    input = JSON.parse(json) as unknown;
  } catch {
    return {
      valid: false,
      issues: [{ path: "$", message: "Project file is not valid JSON." }],
    };
  }

  return validateProject(input);
}

/**
 * Serialize only validated project data so malformed objects cannot be saved
 * as apparently valid project files.
 */
export function serializeProject(input: unknown): ProjectSerializationResult {
  const result = validateProject(input);

  if (!result.valid) {
    return { valid: false, issues: result.issues };
  }

  return {
    valid: true,
    json: JSON.stringify(result.value, null, 2),
    issues: [],
  };
}

/** A small type-level helper for callers that already hold validated data. */
export function serializeValidatedProject(project: ProjectDocument): string {
  const result = serializeProject(project);
  if (!result.valid) {
    throw new TypeError("Cannot serialize an invalid project document.");
  }
  return result.json;
}
