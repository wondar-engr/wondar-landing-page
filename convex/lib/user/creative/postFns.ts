import { mutation, query } from "../../../_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "../../../auth";
import { paginationOptsValidator } from "convex/server";
import { internal } from "@convex/_generated/api";
import { Id } from "../../../_generated/dataModel";
import { sendNotification } from "@convex/lib/notifications";

export const createPost = mutation({
    args: {
        caption: v.optional(v.string()),
        media: v.array(
            v.object({
                url: v.string(),
                type: v.union(v.literal("IMAGE"), v.literal("VIDEO")),
            }),
        ),
        serviceId: v.optional(v.id("services")),
        tags: v.array(v.string()),
        visibility: v.union(v.literal("PUBLIC"), v.literal("FOLLOWERS_ONLY")),
    },
    handler: async (ctx, args) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throw new Error("Not authenticated");

        if (args.media.length === 0)
            throw new Error("At least one media item required");
        if (args.media.length > 10) throw new Error("Maximum 10 media items");

        const postId = await ctx.db.insert("posts", {
            creativeId,
            caption: args.caption,
            media: args.media,
            serviceId: args.serviceId,
            tags: args.tags,
            visibility: args.visibility,
            stats: { views: 0, likes: 0 },
            createdAt: Date.now(),
        });

        // After postId is created, fetch creative profile for notification copy
        const creativeProfile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", q => q.eq("userId", creativeId))
            .first();

        const creativeDisplayName =
            (
                await ctx.db
                    .query("creativeProfiles")
                    .withIndex("by_userId", q => q.eq("userId", creativeId))
                    .first()
            )?.businessName ||
            `${creativeProfile?.firstName ?? ""} ${creativeProfile?.lastName ?? ""}`.trim() ||
            "A creative you support";

        // Get all supporters
        const supporters = await ctx.db
            .query("supports")
            .withIndex("by_supported", q => q.eq("supportedId", creativeId))
            .collect();

        // Send in-app + push to each supporter
        await Promise.all(
            supporters.map(s =>
                sendNotification(ctx, {
                    userId: s.supporterId,
                    title: `${creativeDisplayName} posted something new`,
                    body: args.caption
                        ? args.caption.slice(0, 100)
                        : args.media[0].type === "VIDEO"
                          ? "Posted a new video"
                          : "Posted a new photo",
                    type: "GENERAL",
                    // There is no post page yet, so the app opens the creative's page
                    meta: {
                        screen: "post_detail",
                        id: postId,
                        creativeId,
                    },
                }),
            ),
        );

        // Telegram alert for admin awareness
        await ctx.scheduler.runAfter(
            0,
            internal.lib.appActions.notifications.sendTelegramNotification,
            {
                text: [
                    `📸 NEW POST`,
                    ``,
                    `🎨 Creative: ${creativeDisplayName}`,
                    `👥 Notified: ${supporters.length} supporter${supporters.length !== 1 ? "s" : ""}`,
                    `🔍 Visibility: ${args.visibility}`,
                    args.caption
                        ? `💬 Caption: ${args.caption.slice(0, 80)}`
                        : null,
                    `🆔 Post ID: ${postId}`,
                ]
                    .filter(Boolean)
                    .join("\n"),
                category: "GENERAL",
            },
        );

        return { postId };
    },
});

export const getMyPosts = query({
    args: { paginationOpts: paginationOptsValidator },
    handler: async (ctx, { paginationOpts }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) return { page: [], isDone: true, continueCursor: "" };

        const result = await ctx.db
            .query("posts")
            .withIndex("by_creative", q => q.eq("creativeId", creativeId))
            .order("desc")
            .paginate(paginationOpts);

        const enriched = await Promise.all(
            result.page.map(async post => {
                const likes = await ctx.db
                    .query("postLikes")
                    .withIndex("by_postId", q => q.eq("postId", post._id))
                    .collect();

                let service = null;
                if (post.serviceId) {
                    const s = await ctx.db.get(post.serviceId);
                    if (s) service = { _id: s._id, name: s.name };
                }

                return {
                    ...post,
                    likeCount: likes.length,
                    likedByMe: likes.some(l => l.userId === creativeId),
                    service,
                };
            }),
        );

        return { ...result, page: enriched };
    },
});

export const getCreativePosts = query({
    args: { creativeId: v.string() },
    handler: async (ctx, { creativeId }) => {
        return ctx.db
            .query("posts")
            .withIndex("by_creative", q => q.eq("creativeId", creativeId))
            .filter(q => q.eq(q.field("visibility"), "PUBLIC"))
            .order("desc")
            .collect();
    },
});

// One post, for the post page (opened from a "posted something new" alert)
export const getPost = query({
    args: { postId: v.id("posts") },
    handler: async (ctx, { postId }) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) return null;

        const post = await ctx.db.get(postId);
        if (!post) return null;

        const isOwner = post.creativeId === userId;
        if (!isOwner && post.visibility === "FOLLOWERS_ONLY") {
            const supports = await ctx.db
                .query("supports")
                .withIndex("by_supported", q =>
                    q.eq("supportedId", post.creativeId),
                )
                .collect();
            if (!supports.some(s => s.supporterId === userId)) return null;
        }

        const likes = await ctx.db
            .query("postLikes")
            .withIndex("by_postId", q => q.eq("postId", postId))
            .collect();

        let service: { _id: Id<"services">; name: string } | null = null;
        if (post.serviceId) {
            const svc = await ctx.db.get(post.serviceId);
            if (svc) service = { _id: svc._id, name: svc.name };
        }

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_userId", q => q.eq("userId", post.creativeId))
            .first();
        const creativeProfile = await ctx.db
            .query("creativeProfiles")
            .withIndex("by_userId", q => q.eq("userId", post.creativeId))
            .first();

        return {
            _id: post._id,
            createdAt: post.createdAt,
            creativeId: post.creativeId,
            media: post.media,
            caption: post.caption,
            tags: post.tags,
            likeCount: likes.length,
            likedByMe: likes.some(l => l.userId === userId),
            service,
            creative: {
                userId: post.creativeId,
                name:
                    creativeProfile?.businessName ||
                    `${profile?.firstName ?? ""} ${profile?.lastName ?? ""}`.trim() ||
                    "Creative",
                avatar: profile?.avatar,
            },
        };
    },
});

// Edits the caption, tags and linked service of your own post.
// Photos and videos are not changed here; delete the post to replace them.
export const updatePost = mutation({
    args: {
        postId: v.id("posts"),
        caption: v.optional(v.string()),
        tags: v.array(v.string()),
        // Pass null to remove the linked service
        serviceId: v.union(v.id("services"), v.null()),
    },
    handler: async (ctx, { postId, caption, tags, serviceId }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throw new Error("Not authenticated");

        const post = await ctx.db.get(postId);
        if (!post) throw new Error("Post not found");
        if (post.creativeId !== creativeId) throw new Error("Not authorized");

        if (serviceId) {
            const service = await ctx.db.get(serviceId);
            if (!service || service.userId !== creativeId) {
                throw new Error("Service not found");
            }
        }

        await ctx.db.patch(postId, {
            caption: caption?.trim() || undefined,
            tags: tags.map(t => t.trim()).filter(Boolean),
            serviceId: serviceId ?? undefined,
            updatedAt: Date.now(),
        });
        return { success: true };
    },
});

export const deletePost = mutation({
    args: { postId: v.id("posts") },
    handler: async (ctx, { postId }) => {
        const creativeId = await getAuthUserId(ctx);
        if (!creativeId) throw new Error("Not authenticated");

        const post = await ctx.db.get(postId);
        if (!post) throw new Error("Post not found");
        if (post.creativeId !== creativeId) throw new Error("Not authorized");

        await ctx.db.delete(postId);
        return { success: true };
    },
});
