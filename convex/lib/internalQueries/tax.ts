import { v } from "convex/values";
import { internalQuery, type QueryCtx } from "../../_generated/server";
import type { Id } from "../../_generated/dataModel";
import {
    DEFAULT_SERVICE_TAX_CODE,
    DEFAULT_TAX_CODE_KEY,
    TAX_ENABLED_KEY,
    TAX_PLATFORM_FEE_KEY,
    TAX_TRAVEL_FEE_KEY,
} from "../../utils/constants/tax";
import { resolveBookingLocation } from "../../utils/helpers/bookingLocation";
import { taxAddressFromLocation } from "../../utils/helpers/tax";
import { PlaceValidator } from "../../validators/place";
import { BookingLocationModeUnion } from "../../validators/unions/bookings";

/** The tax settings and the tax code for one service's category. */
async function readTaxSettings(ctx: QueryCtx, serviceId: Id<"services">) {
    const setting = async (key: string) =>
        (
            await ctx.db
                .query("systemConfig")
                .withIndex("by_key", q => q.eq("key", key))
                .unique()
        )?.value;

    const [enabled, platformFeeTaxable, travelFeeTaxable, defaultCode] =
        await Promise.all([
            setting(TAX_ENABLED_KEY),
            setting(TAX_PLATFORM_FEE_KEY),
            setting(TAX_TRAVEL_FEE_KEY),
            setting(DEFAULT_TAX_CODE_KEY),
        ]);

    const service = await ctx.db.get(serviceId);
    const category = service ? await ctx.db.get(service.categoryId) : null;

    // The group is the broad kind of creative: Photography, Videography...
    const groups = category?.groupIds
        ? (
              await Promise.all(category.groupIds.map(id => ctx.db.get(id)))
          ).filter(group => group !== null)
        : [];
    const group = groups.find(g => g.taxCode) ?? groups[0];

    const fallbackCode =
        typeof defaultCode === "string" && defaultCode.trim()
            ? defaultCode.trim()
            : DEFAULT_SERVICE_TAX_CODE;

    return {
        enabled: enabled === true,
        // Taxed unless an admin switched it off
        platformFeeTaxable: platformFeeTaxable !== false,
        travelFeeTaxable: travelFeeTaxable !== false,
        // The category's own code first, then its group's, then the default
        serviceTaxCode:
            category?.taxCode?.trim() ||
            group?.taxCode?.trim() ||
            fallbackCode,
        categoryGroup: group?.name,
    };
}

/**
 * Everything needed to work out tax on a booking's payments: the settings,
 * the tax code for the service's category, and where the service takes place.
 * `address` is null when the booking has no usable US address.
 */
export const getTaxContext = internalQuery({
    args: { bookingId: v.id("bookings") },
    handler: async (ctx, { bookingId }) => {
        const booking = await ctx.db.get(bookingId);
        const settings = booking
            ? await readTaxSettings(ctx, booking.serviceId)
            : null;
        return {
            enabled: settings?.enabled ?? false,
            platformFeeTaxable: settings?.platformFeeTaxable ?? true,
            travelFeeTaxable: settings?.travelFeeTaxable ?? true,
            serviceTaxCode: settings?.serviceTaxCode ?? DEFAULT_SERVICE_TAX_CODE,
            categoryGroup: settings?.categoryGroup,
            address: taxAddressFromLocation(booking?.location),
        };
    },
});

/**
 * The same, for a booking that hasn't been made yet (the review screen).
 * The place is worked out the way the booking will work it out.
 */
export const getTaxPreviewContext = internalQuery({
    args: {
        serviceId: v.id("services"),
        locationMode: v.optional(BookingLocationModeUnion),
        clientLocation: v.optional(PlaceValidator),
    },
    handler: async (ctx, { serviceId, locationMode, clientLocation }) => {
        const settings = await readTaxSettings(ctx, serviceId);
        const service = await ctx.db.get(serviceId);
        const creative = service
            ? await ctx.db
                  .query("creativeProfiles")
                  .withIndex("by_userId", q => q.eq("userId", service.userId))
                  .first()
            : null;

        let address = null;
        if (service && creative) {
            try {
                address = taxAddressFromLocation(
                    resolveBookingLocation({
                        service,
                        creative,
                        mode: locationMode,
                        clientPlace: clientLocation,
                    }),
                );
            } catch {
                // A place that can't be booked can't be taxed either
                address = null;
            }
        }

        return { ...settings, address };
    },
});
