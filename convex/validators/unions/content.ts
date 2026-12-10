import { v } from "convex/values";

export const MediaTypeUnion = v.union(
    v.literal("IMAGE"),
    v.literal("VIDEO"),
    v.literal("AUDIO"),
    v.literal("DOCUMENT"),
);

export const NotificationTypeUnion = v.union(
    v.literal("MESSAGE"),
    v.literal("BOOKING"),
    v.literal("GENERAL"),
    v.literal("ADMIN"),
    v.literal("REVIEW"),
    v.literal("PAYMENT"),
    v.literal("SUPPORT"),
    v.literal("LIKE"),
);

export const ReviewRoleUnion = v.union(
    v.literal("CLIENT"),
    v.literal("CREATIVE"),
);

export const MessageTypeUnion = v.union(
    v.literal("TEXT"),
    v.literal("IMAGE"),
    v.literal("SYSTEM"),
);

export const PostVisibilityUnion = v.union(
    v.literal("PUBLIC"),
    v.literal("FOLLOWERS_ONLY"),
);

export const PostMediaTypeUnion = v.union(
    v.literal("IMAGE"),
    v.literal("VIDEO"),
);
