import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createDeposit = mutation({
  args: {
    asset: v.string(),
    amount: v.number(),
    network: v.string(),
    senderAddress: v.optional(v.string()),
    transactionId: v.optional(v.string()),
    // Note: File handling would need to be implemented with Convex storage
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    return await ctx.db.insert("deposits", {
      userId,
      asset: args.asset,
      amount: args.amount,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const getUserDeposits = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("deposits")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const createWithdrawal = mutation({
  args: {
    asset: v.string(),
    amount: v.number(),
    address: v.string(),
    fundPassword: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    // Check user balance
    const userBalance = await ctx.db
      .query("userBalances")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userBalance || userBalance.balance < args.amount) {
      throw new Error("Insufficient balance");
    }

    // Create withdrawal record
    const withdrawalId = await ctx.db.insert("withdrawals", {
      userId,
      asset: args.asset,
      amount: args.amount,
      address: args.address,
      status: "pending",
      createdAt: Date.now(),
    });

    // Temporarily deduct from balance (pending approval)
    await ctx.db.patch(userBalance._id, {
      balance: userBalance.balance - args.amount,
    });

    return withdrawalId;
  },
});

export const getUserWithdrawals = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("withdrawals")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});
