// Gateway settings: `.env` in the repository root, with the caller's environment taking precedence.
// Every setting is required; there are no silent defaults (see .env.example).

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export interface GatewayConfig {
  readonly clientDirectory: string;
  readonly host: string;
  readonly port: number;
  readonly allowedOrigins: readonly string[];
  readonly auth: { readonly host: string; readonly port: number };
  readonly world: { readonly host: string; readonly port: number };
  /** Third-party add-on folders (ADDONS_DIR, optional): the client's `Interface\AddOns\` on disk (DiskAddOns.ts). */
  readonly addOnsDirectory?: string | undefined;
  /** The client's WTF folder for add-ons (WTF_DIR, optional): SavedVariables and AddOns.txt (WtfFolder.ts). */
  readonly wtfDirectory?: string | undefined;
}

/** `KEY=value` lines; `#` comments and blank lines ignored. No interpolation, no quoting rules. */
export function parseEnvFile(text: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const equals = line.indexOf("=");
    if (equals <= 0) continue;
    values.set(line.slice(0, equals).trim(), line.slice(equals + 1).trim());
  }
  return values;
}

export function loadGatewayConfig(
  environment: NodeJS.ProcessEnv = process.env,
  envFile: string = resolve(import.meta.dirname, "../../.env"),
): GatewayConfig {
  const file = existsSync(envFile) ? parseEnvFile(readFileSync(envFile, "utf8")) : new Map<string, string>();
  const get = (name: string): string => {
    const value = environment[name] ?? file.get(name);
    if (value === undefined || value === "") throw new Error(`${name} is not set (see .env.example)`);
    return value;
  };
  const optional = (name: string): string | undefined => {
    const value = environment[name] ?? file.get(name);
    return value === undefined || value === "" ? undefined : resolve(value);
  };
  const port = (name: string): number => {
    const value = Number(get(name));
    if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error(`${name} must be a port number`);
    return value;
  };
  return {
    clientDirectory: get("CLIENT_DIR"),
    host: get("GATEWAY_HOST"),
    port: port("GATEWAY_PORT"),
    allowedOrigins: get("ALLOWED_ORIGINS").split(",").map((origin) => origin.trim()).filter(Boolean),
    auth: { host: get("AUTH_HOST"), port: port("AUTH_PORT") },
    world: { host: get("WORLD_HOST"), port: port("WORLD_PORT") },
    addOnsDirectory: optional("ADDONS_DIR"),
    wtfDirectory: optional("WTF_DIR"),
  };
}

/**
 * ADDONS_DIR and WTF_DIR serve and write files on this machine for the page: only on a loopback
 * address, like --agent.
 */
export function checkAddOnHost(config: GatewayConfig): void {
  if ((config.addOnsDirectory || config.wtfDirectory) && !LOOPBACK.has(config.host)) {
    throw new Error(`ADDONS_DIR and WTF_DIR need a loopback GATEWAY_HOST, not ${config.host}`);
  }
}

const LOOPBACK = new Set(["127.0.0.1", "::1", "localhost"]);

/** The test account for `--test-login`: required in `.env`, and only for a gateway on a loopback address. */
/** --agent: automation commands reach the page; any local program can then run code in it. */
export function checkAgentHost(config: GatewayConfig): void {
  if (!LOOPBACK.has(config.host)) throw new Error(`--agent needs a loopback GATEWAY_HOST, not ${config.host}`);
}

/**
 * The test logins by slot: "1" is TEST_ACCOUNT / TEST_PASSWORD (required), "2" and "3" TEST_ACCOUNT_2 /
 * TEST_PASSWORD_2 and so on when set (further pages, e.g. to group with the first).
 */
export function loadTestLogin(
  config: GatewayConfig,
  environment: NodeJS.ProcessEnv = process.env,
  envFile: string = resolve(import.meta.dirname, "../../.env"),
): ReadonlyMap<string, { account: string; password: string }> {
  if (!LOOPBACK.has(config.host)) throw new Error(`--test-login needs a loopback GATEWAY_HOST, not ${config.host}`);
  const file = existsSync(envFile) ? parseEnvFile(readFileSync(envFile, "utf8")) : new Map<string, string>();
  const read = (key: string) => environment[key] ?? file.get(key);
  const account = read("TEST_ACCOUNT");
  const password = read("TEST_PASSWORD");
  if (!account || !password) throw new Error("--test-login: TEST_ACCOUNT/TEST_PASSWORD are not set (tools/create-test-account.ts)");
  const logins = new Map([["1", { account, password }]]);
  for (const slot of ["2", "3"]) {
    const account = read(`TEST_ACCOUNT_${slot}`);
    const password = read(`TEST_PASSWORD_${slot}`);
    if (account && password) logins.set(slot, { account, password });
  }
  return logins;
}
