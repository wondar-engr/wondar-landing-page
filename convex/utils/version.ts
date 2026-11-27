// App version rules, shared by the backend, the admin and the mobile app.

export type AppPlatform = "ios" | "android";

export interface PlatformUpdateConfig {
  /** Anything older is blocked until it updates. "" = block nobody. */
  minVersion: string;
  /** Anything older is nudged to update. "" = no nudge. */
  latestVersion: string;
  storeUrl: string;
}

export type AppUpdateConfig = Record<AppPlatform, PlatformUpdateConfig>;

export type UpdateState = "required" | "available" | "none";

const EMPTY_PLATFORM: PlatformUpdateConfig = {
  minVersion: "",
  latestVersion: "",
  storeUrl: "",
};

export const EMPTY_UPDATE_CONFIG: AppUpdateConfig = {
  ios: EMPTY_PLATFORM,
  android: EMPTY_PLATFORM,
};

export const isValidVersion = (value: string) =>
  /^\d+(\.\d+){0,2}$/.test(value);

/** Negative when a is older than b, 0 when equal, positive when newer. */
export function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

const isOlder = (current: string, target: string) =>
  isValidVersion(target) && compareVersions(current, target) < 0;

/**
 * What a build should be told. Anything missing or unreadable means "none",
 * so a bad setting can never lock people out. Without a store link nobody is
 * blocked, because they would have no way to update.
 */
export function getUpdateState(
  currentVersion: string,
  config: PlatformUpdateConfig | undefined,
): UpdateState {
  if (!config?.storeUrl || !isValidVersion(currentVersion)) return "none";
  if (isOlder(currentVersion, config.minVersion)) return "required";
  if (isOlder(currentVersion, config.latestVersion)) return "available";
  return "none";
}
