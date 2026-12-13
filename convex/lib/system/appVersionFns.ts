import { DAY_MS } from "../../utils/constants/time";
import { mutation, query, type QueryCtx } from "../../_generated/server";
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "../../auth";
import { requireAccessProfile } from "../../utils/helpers/auth";
import {
  adminUrl,
  alertAdmins,
  profileName,
} from "../../utils/helpers/adminAlerts";
import {
  compareVersions,
  EMPTY_UPDATE_CONFIG,
  isValidVersion,
  type AppUpdateConfig,
  type PlatformUpdateConfig,
} from "../../utils/version";
import { getUserSettingsRow } from "../../utils/userSettings";

const CONFIG_KEY = "app_update";
const SEEN_REFRESH_MS = DAY_MS;

const platformValidator = v.object({
  minVersion: v.string(),
  latestVersion: v.string(),
  storeUrl: v.string(),
});

const findConfig = (ctx: QueryCtx) =>
  ctx.db
    .query("systemConfig")
    .withIndex("by_key", (q) => q.eq("key", CONFIG_KEY))
    .first();

// Public: the app needs this before sign-in
export const getAppUpdateConfig = query({
  args: {},
  handler: async (ctx): Promise<AppUpdateConfig> => {
    const config = await findConfig(ctx);
    // Only written by setAppUpdateConfig, which validates the shape
    const value: AppUpdateConfig | undefined = config?.value;
    return value ?? EMPTY_UPDATE_CONFIG;
  },
});

function cleanPlatform(
  label: string,
  input: PlatformUpdateConfig,
): PlatformUpdateConfig {
  const minVersion = input.minVersion.trim();
  const latestVersion = input.latestVersion.trim();
  const storeUrl = input.storeUrl.trim();

  for (const version of [minVersion, latestVersion]) {
    if (version && !isValidVersion(version)) {
      throw new ConvexError(`${label}: "${version}" is not a version like 1.2.4`);
    }
  }
  if (
    minVersion &&
    latestVersion &&
    compareVersions(minVersion, latestVersion) > 0
  ) {
    throw new ConvexError(
      `${label}: the minimum version can't be newer than the latest version`,
    );
  }
  if ((minVersion || latestVersion) && !storeUrl.startsWith("https://")) {
    throw new ConvexError(`${label}: add the store link (starting with https://)`);
  }

  return { minVersion, latestVersion, storeUrl };
}

export const setAppUpdateConfig = mutation({
  args: { ios: platformValidator, android: platformValidator },
  handler: async (ctx, args) => {
    const admin = await requireAccessProfile(ctx, "settings");

    const value: AppUpdateConfig = {
      ios: cleanPlatform("iOS", args.ios),
      android: cleanPlatform("Android", args.android),
    };

    const existing = await findConfig(ctx);
    const change = {
      value,
      updatedAt: Date.now(),
      updatedBy: admin.userId,
    };
    if (existing) {
      await ctx.db.patch(existing._id, change);
    } else {
      await ctx.db.insert("systemConfig", {
        key: CONFIG_KEY,
        description: "Minimum and latest app versions per platform",
        category: "SYSTEM",
        isEditable: true,
        ...change,
      });
    }

    const line = (label: string, p: PlatformUpdateConfig) =>
      `${label}: minimum ${p.minVersion || "none"}, latest ${p.latestVersion || "none"}`;

    await alertAdmins(ctx, [
      `📲 APP VERSION SETTINGS CHANGED`,
      ``,
      line("iOS", value.ios),
      line("Android", value.android),
      `✍️ By: ${profileName(admin)}`,
      `🔗 ${adminUrl("/dashboard/settings")}`,
    ]);
  },
});

// The app reports its build on launch, so the admin can see who is behind
export const reportAppVersion = mutation({
  args: {
    deviceId: v.optional(v.string()),
    version: v.string(),
    build: v.string(),
    platform: v.union(v.literal("ios"), v.literal("android")),
  },
  handler: async (ctx, { deviceId, version, build, platform }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId || !isValidVersion(version)) return;

    const appBuild = build.slice(0, 20);

    // Per device, for the devices list in the admin
    if (deviceId) {
      const settings = await getUserSettingsRow(ctx, userId);
      const outdated = settings?.devices.some(
        (d) =>
          d.deviceId === deviceId &&
          (d.appVersion !== version || d.appBuild !== appBuild),
      );
      if (settings && outdated) {
        await ctx.db.patch(settings._id, {
          devices: settings.devices.map((d) =>
            d.deviceId === deviceId
              ? { ...d, appVersion: version, appBuild }
              : d,
          ),
        });
      }
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .first();
    if (!profile) return;

    const unchanged =
      profile.appVersion === version &&
      profile.appBuild === appBuild &&
      profile.appPlatform === platform &&
      Date.now() - (profile.appVersionSeenAt ?? 0) < SEEN_REFRESH_MS;
    if (unchanged) return;

    await ctx.db.patch(profile._id, {
      appVersion: version,
      appBuild,
      appPlatform: platform,
      appVersionSeenAt: Date.now(),
    });
  },
});
