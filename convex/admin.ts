import { query, mutation, QueryCtx, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { Id } from "./_generated/dataModel";

// Enhanced admin logging
const logAdminAction = async (ctx: QueryCtx | MutationCtx, action: string, details?: any) => {
  const userId = await getAuthUserId(ctx);
  if (userId) {
    console.log(`Admin Action: ${action} by ${userId}`, details);
    // In a real app, you'd store this in an admin logs table
  }
};

async function assertAdmin(ctx: QueryCtx | MutationCtx) {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
        throw new Error("Not authenticated");
    }
    const userProfile = await ctx.db
        .query("userProfiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
    if (!userProfile?.isAdmin) {
        throw new Error("You are not an admin");
    }
}

export const getAllUsers = query({
    handler: async (ctx) => {
        await assertAdmin(ctx);
        const users = await ctx.db.query("users").collect();
        const profiles = await ctx.db.query("userProfiles").collect();
        const balances = await ctx.db.query("userBalances").collect();

        const profilesByUserId = new Map(profiles.map(p => [p.userId, p]));
        const balancesByUserId = new Map(balances.map(b => [b.userId, b]));

        return users.map(user => {
            const profile = profilesByUserId.get(user._id);
            const balance = balancesByUserId.get(user._id);
            return {
                uid: user._id,
                ...user,
                ...profile,
                portfolio: {
                    balance: balance?.balance ?? 0,
                }
            };
        });
    }
});

export const getAllTrades = query({
    handler: async (ctx) => {
        await assertAdmin(ctx);
        const trades = await ctx.db.query("timedTrades").collect();
        return trades.map(t => ({
            id: t._id,
            userId: t.userId,
            pair: t.pair,
            stake: t.stake,
            pnl: t.profit ?? (t.isWin === false ? -t.stake : 0),
            status: t.isWin ? 'Win' : (t.isWin === false ? 'Loss' : 'Active'),
            endTime: t.closeTimestamp,
        }));
    }
});

export const getAllTransactions = query({
    handler: async (ctx) => {
        await assertAdmin(ctx);
        // NOTE: This is a simplified version. In a real app, you'd query
        // deposits, withdrawals, etc. and combine them.
        const trades = await ctx.db.query("timedTrades").filter(q => q.eq(q.field("status"), "closed")).collect();
        return trades.map(t => ({
            id: t._id,
            userId: t.userId,
            type: "Trade",
            amount: t.profit ?? (t.isWin === false ? -t.stake : 0),
            details: `${t.direction} ${t.pair} @ ${t.entryPrice}`,
            date: t.closeTimestamp,
        }));
    }
});

export const getSharedIps = query({
    handler: async (ctx) => {
        await assertAdmin(ctx);
        await logAdminAction(ctx, "getSharedIps");
        const profiles = await ctx.db.query("userProfiles").collect();
        const users = await ctx.db.query("users").collect();
        const userMap = new Map(users.map(u => [u._id, u.name]));

        const ipMap: Record<string, Set<string>> = {};

        for (const profile of profiles) {
            if (profile.loginHistory) {
                for (const login of profile.loginHistory) {
                    if (!ipMap[login.ip]) {
                        ipMap[login.ip] = new Set();
                    }
                    const userName = userMap.get(profile.userId);
                    if (userName) {
                        ipMap[login.ip].add(userName);
                    }
                }
            }
        }

        return Object.entries(ipMap)
            .filter(([, userNames]) => userNames.size > 1)
            .map(([ipAddress, userNames]) => ({
                ipAddress,
                userNames: Array.from(userNames),
            }));
    }
});

export const updateUserStatus = mutation({
    args: {
        userId: v.id("users"),
        status: v.union(v.literal("active"), v.literal("suspended"), v.literal("banned")),
        reason: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        await assertAdmin(ctx);
        await logAdminAction(ctx, "updateUserStatus", { userId: args.userId, status: args.status });

        const profile = await ctx.db
            .query("userProfiles")
            .withIndex("by_user", (q) => q.eq("userId", args.userId))
            .first();

        if (profile) {
            await ctx.db.patch(profile._id, {
                status: args.status,
                updatedAt: Date.now(),
            });

            // Log admin action
            await ctx.db.insert("adminLogs", {
                adminId: await getAuthUserId(ctx) as any,
                action: "update_user_status",
                targetUserId: args.userId,
                details: `Changed status to ${args.status}. Reason: ${args.reason || 'None provided'}`,
                timestamp: Date.now(),
            });
        }

        return { success: true };
    },
});
