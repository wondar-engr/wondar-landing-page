import { v } from "convex/values";

export const UserTypeUnion = v.union(
    v.literal("CLIENT"),
    v.literal("CREATIVE"),
);

export const UserRoleUnion = v.union(
    v.literal("SUPER_ADMIN"),
    v.literal("ADMIN"),
    v.literal("USER"),
);

export const AccountStatusUnion = v.union(
    v.literal("ACTIVE"),
    v.literal("SUSPENDED"),
    v.literal("PENDING"),
    v.literal("REJECTED"),
    v.literal("UNDER_REVIEW"),
);

export const PlatformDeviceUnion = v.union(
    v.literal("IOS"),
    v.literal("ANDROID"),
    v.literal("WEB"),
    v.literal("UNKNOWN"),
);

export const SuspensionStatusUnion = v.union(
    v.literal("ACTIVE"),
    v.literal("EXPIRED"),
    v.literal("REVOKED"),
);

export const PermissionStatusUnion = v.union(
    v.literal("GRANTED"),
    v.literal("DENIED"),
    v.literal("UNDETERMINED"),
);

export const TesterStatusUnion = v.union(
    v.literal("pending"),
    v.literal("added"),
    v.literal("contacted"),
    v.literal("rejected"),
    v.literal("registered"),
);
