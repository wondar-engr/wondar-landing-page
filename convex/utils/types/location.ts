export type LocationMode = "AT_CREATIVE" | "AT_CLIENT";

/** A place on the map, as the address search returns it. */
export interface Place {
    address: string;
    city: string;
    state: string;
    zipCode: string;
    lat: number;
    lng: number;
    label?: string;
}
