import type { MutationCtx, QueryCtx } from "../../_generated/server";

export type DbCtx = QueryCtx | MutationCtx;

export type Point = { lat: number; lng: number };
