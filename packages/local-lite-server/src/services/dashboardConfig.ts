import { importUserModule, resolveProjectFile } from '../core/resolve.js';

let dashboardConfigImportVersion = 0;

export interface DashboardConfigOptions {
  /** Tables hidden from the Data Browser table selector. */
  excludedDataBrowserTables?: readonly string[];
  /** Columns hidden from the Data Browser table view (supports `*` wildcards). */
  excludedDataBrowserColumns?: readonly string[];
  /** Whether the "+ Insert Row" button and row creation are enabled in the Data Browser. */
  allowDataBrowserCreate?: boolean;
  /** Whether editing existing rows is enabled in the Data Browser (default: `true`). */
  allowDataBrowserEdit?: boolean;
  /** Whether deleting rows is enabled in the Data Browser (default: `true`). */
  allowDataBrowserDelete?: boolean;
  /** Default rows per page in the Data Browser. */
  defaultDataBrowserPageSize?: number;
  /** Max referenced rows fetched for `*_id` foreign-key dropdowns. */
  foreignKeyOptionLimit?: number;
  /** Candidate column names (in priority order) used as labels in `*_id` dropdowns. */
  foreignKeyDisplayFields?: readonly string[];
  /** Whether backup import & server backup restore are enabled (default: `true`). */
  enableBackupImport?: boolean;
  /** Whether deleting saved backup archives from the dashboard is enabled (default: `true`). */
  enableBackupDelete?: boolean;
  /** Whether adding, editing, and deleting runtime environment variables in the dashboard is enabled (default: `true`). */
  enableEnvEditor?: boolean;
  /** Whether creating buckets, uploading files, and deleting files in the dashboard is enabled (default: `true`). */
  enableStorageUpload?: boolean;
}

/** Type-safe helper for authoring `src/dashboard.config.ts`. */
export function defineDashboardConfig<T extends DashboardConfigOptions>(
  config: T,
): T {
  return config;
}

/**
 * Loads user overrides from `src/dashboard.config.ts` or `dashboard.config.{ts,mjs}`
 * in `cwd` (returns `{}` when no config file is present).
 */
export async function loadDashboardConfigOverrides(
  cwd = process.cwd(),
  explicitPath?: string,
): Promise<DashboardConfigOptions> {
  const configFile = resolveProjectFile(
    explicitPath,
    'DASHBOARD_CONFIG',
    [
      'src/dashboard.config.ts',
      'dashboard.config.ts',
      'dashboard.config.mjs',
    ],
    cwd,
  );
  if (!configFile) return {};
  const mod = await importUserModule(
    configFile,
    `?t=${Date.now()}-${dashboardConfigImportVersion++}`,
  );
  const cfg = (mod as { default?: unknown })?.default ?? mod;
  if (!isRecord(cfg)) {
    throw new Error(
      `Invalid dashboard config in ${configFile}: expected an object export.`,
    );
  }
  return cfg as DashboardConfigOptions;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isBackupImportEnabled(cfg: DashboardConfigOptions): boolean {
  return cfg.enableBackupImport !== false;
}
