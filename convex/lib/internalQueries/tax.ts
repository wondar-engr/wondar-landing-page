import { v } from "convex/values";
import { internalQuery } from "../../_generated/server";
import { DEFAULT_SERVICE_TAX_CODE } from "../../utils/constants/tax";
import { resolveBookingLocation } from "../../utils/helpers/bookingLocation";
import { taxAddressFromLocation } from "../../utils/helpers/tax";
import { readTaxSettings } from "../../utils/helpers/taxSettings";
import { PlaceValidator } from "../../validators/place";
import { BookingLocationModeUnion } from "../../validators/unions/bookings";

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
