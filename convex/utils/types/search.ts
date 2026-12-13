export interface SearchResult {
    kind: "BOOKING" | "USER" | "SERVICE";
    id: string;
    title: string;
    detail: string;
    path: string;
}
