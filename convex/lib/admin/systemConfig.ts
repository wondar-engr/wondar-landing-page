import { FEE_SETTING_KEYS } from "../../utils/constants/fees";
import { mutation, query } from "../../_generated/server";
import { SystemConfigCategoryUnion } from "../../unions";
import { ConvexError, v } from "convex/values";
import { requireAccessProfile } from "../../utils/helpers/auth";
import { validateRefundTiers } from "../../utils/refundPolicy";
import { validateFeeSettings } from "../../utils/feeSettings";
import { getConfigNumber } from "../../utils/helpers/config";
import {
  DEFAULT_TAX_CODE_KEY,
  TAX_CODE_PATTERN,
  TAX_SWITCH_KEYS,
} from "../../utils/constants/tax";

/**
 * Get a single config value by key
 */
export const getConfig = query({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const config = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();

    return config?.value ?? null;
  },
});

/**
 * Get multiple config values by keys
 */
export const getConfigs = query({
  args: { keys: v.array(v.string()) },
  handler: async (ctx, args) => {
    const configs: Record<string, unknown> = {};

    for (const key of args.keys) {
      const config = await ctx.db
        .query("systemConfig")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique();

      configs[key] = config?.value ?? null;
    }

    return configs;
  },
});

/**
 * Get all configs by category
 */
export const getConfigsByCategory = query({
  args: {
    category: SystemConfigCategoryUnion,
  },
  handler: async (ctx, args) => {
    const configs = await ctx.db
      .query("systemConfig")
      .withIndex("by_category", (q) => q.eq("category", args.category))
      .collect();

    return configs;
  },
});

/**
 * Get all configs (admin only)
 */
export const getAllConfigs = query({
  args: {},
  handler: async (ctx) => {
    await requireAccessProfile(ctx, "settings");
    const configs = await ctx.db.query("systemConfig").collect();
    return configs;
  },
});

/**
 * Update a config value (admin only)
 */
export const updateConfig = mutation({
  args: {
    key: v.string(),
    value: v.any(),
  },
  handler: async (ctx, args) => {
    await requireAccessProfile(ctx, "settings");

    const config = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();

    if (!config) {
      throw new Error(`Config not found: ${args.key}`);
    }

    if (!config.isEditable) {
      throw new Error(`Config is not editable: ${args.key}`);
    }

    if (args.key === "cancellation_policy") {
      const problem = validateRefundTiers(args.value);
      if (problem) throw new ConvexError(problem);
    }

    if ((TAX_SWITCH_KEYS as readonly string[]).includes(args.key)) {
      if (typeof args.value !== "boolean") {
        throw new ConvexError("This setting is on or off.");
      }
    }

    if (args.key === DEFAULT_TAX_CODE_KEY) {
      if (typeof args.value !== "string" || !TAX_CODE_PATTERN.test(args.value.trim())) {
        throw new ConvexError(
          "A Stripe tax code looks like txcd_20030000.",
        );
      }
      args.value = args.value.trim();
    }

    if ((FEE_SETTING_KEYS as readonly string[]).includes(args.key)) {
      const read = async (key: string, fallback: number) =>
        key === args.key
          ? Number(args.value)
          : await getConfigNumber(ctx, key, fallback);
      const problem = validateFeeSettings({
        creativePercent: await read("platform_fee_percent_creative", 15),
        minBookingPercent: await read("booking_fee_percent_min", 20),
        maxBookingPercent: await read("booking_fee_percent_max", 50),
      });
      if (problem) throw new ConvexError(problem);
    }

    await ctx.db.patch(config._id, {
      value: args.value,
      updatedAt: Date.now(),
      // updatedBy: the admin who made the change,
    });

    return { success: true };
  },
});

/**
 * Bulk update configs (admin only)
 */
export const updateConfigs = mutation({
  args: {
    updates: v.array(
      v.object({
        key: v.string(),
        value: v.any(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await requireAccessProfile(ctx, "settings");

    const results = [];

    for (const update of args.updates) {
      const config = await ctx.db
        .query("systemConfig")
        .withIndex("by_key", (q) => q.eq("key", update.key))
        .unique();

      if (!config) {
        results.push({
          key: update.key,
          success: false,
          error: "Not found",
        });
        continue;
      }

      if (!config.isEditable) {
        results.push({
          key: update.key,
          success: false,
          error: "Not editable",
        });
        continue;
      }

      await ctx.db.patch(config._id, {
        value: update.value,
        updatedAt: Date.now(),
      });

      results.push({ key: update.key, success: true });
    }

    return results;
  },
});
