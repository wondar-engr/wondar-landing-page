import { v } from "convex/values";

/** A place on the map. `label` is a name for it, such as "Home" or a business name. */
export const PlaceValidator = v.object({
    address: v.string(),
    city: v.string(),
    state: v.string(),
    zipCode: v.string(),
    lat: v.number(),
    lng: v.number(),
    label: v.optional(v.string()),
});
