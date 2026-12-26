/**
 * Version 1 of the engine's provider-neutral project contract.
 *
 * This contract intentionally describes production data, not a visual style,
 * renderer, editor, or AI provider. It can evolve through explicit migrations.
 */

export const PROJECT_FORMAT_VERSION = 1 as const;

export type AssetKind =
  | "character"
  | "environment"
  | "prop"
  | "audio"
  | "image"
  | "font"
  | "other";

export interface AssetReference {
  readonly id: string;
  readonly kind: AssetKind;
  /** Stable project-relative path or an explicitly supported URI. */
  readonly source: string;
}

export interface SceneDocument {
  readonly id: string;
  readonly name: string;
  /** Scene length in milliseconds. Must be a positive safe integer. */
  readonly durationMs: number;
  /** References to assets declared in the project asset collection. */
  readonly assetIds: readonly string[];
}

export interface ProjectDocument {
  readonly formatVersion: typeof PROJECT_FORMAT_VERSION;
  readonly id: string;
  readonly name: string;
  /** ISO 8601 timestamp. */
  readonly createdAt: string;
  readonly assets: readonly AssetReference[];
  readonly scenes: readonly SceneDocument[];
}

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

export type ProjectValidationResult =
  | { readonly valid: true; readonly value: ProjectDocument; readonly issues: readonly [] }
  | { readonly valid: false; readonly issues: readonly ValidationIssue[] };

const ASSET_KINDS: readonly string[] = [
  "character",
  "environment",
  "prop",
  "audio",
  "image",
  "font",
  "other",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validate untrusted JSON before it enters the engine.
 * The function is deterministic and has no browser, network, or AI dependency.
 */
export function validateProject(input: unknown): ProjectValidationResult {
  const issues: ValidationIssue[] = [];

  if (!isRecord(input)) {
    return {
      valid: false,
      issues: [{ path: "$", message: "Project must be a JSON object." }],
    };
  }

  if (input.formatVersion !== PROJECT_FORMAT_VERSION) {
    issues.push({
      path: "$.formatVersion",
      message: `Expected project format version ${PROJECT_FORMAT_VERSION}.`,
    });
  }
  if (!isNonEmptyString(input.id)) {
    issues.push({ path: "$.id", message: "Project id must be a non-empty string." });
  }
  if (!isNonEmptyString(input.name)) {
    issues.push({ path: "$.name", message: "Project name must be a non-empty string." });
  }
  if (
    !isNonEmptyString(input.createdAt) ||
    !Number.isFinite(Date.parse(input.createdAt))
  ) {
    issues.push({ path: "$.createdAt", message: "createdAt must be a valid ISO 8601 date string." });
  }

  const assets: AssetReference[] = [];
  const assetIds = new Set<string>();

  if (!Array.isArray(input.assets)) {
    issues.push({ path: "$.assets", message: "Assets must be an array." });
  } else {
    input.assets.forEach((candidate: unknown, index: number) => {
      const path = `$.assets[${index}]`;
      if (!isRecord(candidate)) {
        issues.push({ path, message: "Asset must be a JSON object." });
        return;
      }

      const { id, kind, source } = candidate;
      if (!isNonEmptyString(id)) {
        issues.push({ path: `${path}.id`, message: "Asset id must be a non-empty string." });
      } else if (assetIds.has(id)) {
        issues.push({ path: `${path}.id`, message: `Duplicate asset id: ${id}.` });
      } else {
        assetIds.add(id);
      }

      if (typeof kind !== "string" || !ASSET_KINDS.includes(kind)) {
        issues.push({ path: `${path}.kind`, message: "Asset kind is not supported." });
      }
      if (!isNonEmptyString(source)) {
        issues.push({ path: `${path}.source`, message: "Asset source must be a non-empty string." });
      }

      if (
        isNonEmptyString(id) &&
        typeof kind === "string" &&
        ASSET_KINDS.includes(kind) &&
        isNonEmptyString(source)
      ) {
        assets.push({ id, kind: kind as AssetKind, source });
      }
    });
  }

  const scenes: SceneDocument[] = [];
  const sceneIds = new Set<string>();

  if (!Array.isArray(input.scenes)) {
    issues.push({ path: "$.scenes", message: "Scenes must be an array." });
  } else {
    input.scenes.forEach((candidate: unknown, index: number) => {
      const path = `$.scenes[${index}]`;
      if (!isRecord(candidate)) {
        issues.push({ path, message: "Scene must be a JSON object." });
        return;
      }

      const { id, name, durationMs, assetIds: referencedAssets } = candidate;
      if (!isNonEmptyString(id)) {
        issues.push({ path: `${path}.id`, message: "Scene id must be a non-empty string." });
      } else if (sceneIds.has(id)) {
        issues.push({ path: `${path}.id`, message: `Duplicate scene id: ${id}.` });
      } else {
        sceneIds.add(id);
      }
      if (!isNonEmptyString(name)) {
        issues.push({ path: `${path}.name`, message: "Scene name must be a non-empty string." });
      }
      if (
        typeof durationMs !== "number" ||
        !Number.isSafeInteger(durationMs) ||
        durationMs <= 0
      ) {
        issues.push({
          path: `${path}.durationMs`,
          message: "Scene duration must be a positive safe integer in milliseconds.",
        });
      }

      const validAssetIds: string[] = [];
      if (!Array.isArray(referencedAssets)) {
        issues.push({ path: `${path}.assetIds`, message: "Scene assetIds must be an array." });
      } else {
        referencedAssets.forEach((assetId: unknown, assetIndex: number) => {
          if (!isNonEmptyString(assetId)) {
            issues.push({
              path: `${path}.assetIds[${assetIndex}]`,
              message: "Asset reference must be a non-empty string.",
            });
          } else if (!assetIds.has(assetId)) {
            issues.push({
              path: `${path}.assetIds[${assetIndex}]`,
              message: `Referenced asset does not exist: ${assetId}.`,
            });
          } else {
            validAssetIds.push(assetId);
          }
        });
      }

      if (
        isNonEmptyString(id) &&
        isNonEmptyString(name) &&
        typeof durationMs === "number" &&
        Number.isSafeInteger(durationMs) &&
        durationMs > 0 &&
        Array.isArray(referencedAssets) &&
        referencedAssets.every((assetId: unknown) => isNonEmptyString(assetId) && assetIds.has(assetId))
      ) {
        scenes.push({ id, name, durationMs, assetIds: validAssetIds });
      }
    });
  }

  if (issues.length > 0) {
    return { valid: false, issues };
  }

  // Every field has been checked above; this copy prevents retaining arbitrary input.
  const value: ProjectDocument = {
    formatVersion: PROJECT_FORMAT_VERSION,
    id: input.id as string,
    name: input.name as string,
    createdAt: input.createdAt as string,
    assets,
    scenes,
  };

  return { valid: true, value, issues: [] };
}
