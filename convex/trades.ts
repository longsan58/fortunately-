import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

// Manual trade completion for testing/admin purposes
export const completeTradeManually = mutation({
  args: {
    tradeId: v.id("timedTrades"),
    result: v.union(v.literal("win"), v.literal("lose")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const trade = await ctx.db.get(args.tradeId);
    if (!trade || trade.userId !== userId || trade.status !== "active") {
      throw new Error("Trade not found, not yours, or already completed");
    }

    const isWin = args.result === "win";
    const profit = isWin ? trade.stake * 0.85 : 0;
    
    // Get current price for exit price (or use entry price as fallback)
    const coinSymbol = trade.pair.split('-')[0].toLowerCase();
    const coin = await ctx.db
      .query("cryptoCoins")
      .withIndex("by_symbol", (q) => q.eq("symbol", coinSymbol))
      .first();
    
    const exitPrice = coin?.currentPrice || trade.entryPrice;

    // Update the trade as closed
    await ctx.runMutation(internal.crypto.updateClosedTimedTrade, {
      tradeId: args.tradeId,
      exitPrice,
      profit,
      isWin,
    });

    // Update user statistics
    await ctx.runMutation(internal.users.updateUserStats, {
      userId,
      tradeData: {
        symbol: coinSymbol,
        profit: isWin ? profit : -trade.stake,
        volume: trade.stake,
        isWin,
      },
    });

    return { success: true, isWin, profit };
  },
});

// Get comprehensive trade performance summary
export const getTradePerformance = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const closedTrades = await ctx.db
      .query("timedTrades")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "closed"))
      .collect();

    const totalTrades = closedTrades.length;
    const winningTrades = closedTrades.filter(trade => trade.isWin).length;
    const losingTrades = totalTrades - winningTrades;
    const totalProfit = closedTrades.reduce((sum, trade) => sum + (trade.profit || 0), 0);
    const totalStaked = closedTrades.reduce((sum, trade) => sum + trade.stake, 0);
    const totalLoss = closedTrades
      .filter(trade => !trade.isWin)
      .reduce((sum, trade) => sum + trade.stake, 0);

    // Calculate streaks
    let currentStreak = 0;
    let maxWinStreak = 0;
    let maxLossStreak = 0;
    let tempWinStreak = 0;
    let tempLossStreak = 0;

    for (const trade of closedTrades.reverse()) {
      if (trade.isWin) {
        tempWinStreak++;
        tempLossStreak = 0;
        maxWinStreak = Math.max(maxWinStreak, tempWinStreak);
      } else {
        tempLossStreak++;
        tempWinStreak = 0;
        maxLossStreak = Math.max(maxLossStreak, tempLossStreak);
      }
    }

    // Current streak (last trades)
    if (closedTrades.length > 0) {
      const lastTrade = closedTrades[0]; // Most recent
      currentStreak = lastTrade.isWin ? tempWinStreak : -tempLossStreak;
    }

    return {
      totalTrades,
      winningTrades,
      losingTrades,
      winRate: totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0,
      totalProfit,
      totalLoss,
      totalStaked,
      netProfit: totalProfit - totalLoss,
      netReturn: totalStaked > 0 ? ((totalProfit - totalLoss) / totalStaked) * 100 : 0,
      averageWin: winningTrades > 0 ? totalProfit / winningTrades : 0,
      averageLoss: losingTrades > 0 ? totalLoss / losingTrades : 0,
      currentStreak,
      maxWinStreak,
      maxLossStreak,
      profitFactor: totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0,
    };
  },
});

// Get recent trade results for display
export const getRecentTradeResults = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const limit = args.limit || 10;
    const trades = await ctx.db
      .query("timedTrades")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "closed"))
      .order("desc")
      .take(limit);

    return trades.map(trade => ({
      _id: trade._id,
      pair: trade.pair,
      direction: trade.direction,
      stake: trade.stake,
      profit: trade.profit || 0,
      isWin: trade.isWin || false,
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice,
      duration: trade.duration,
      openTimestamp: trade.openTimestamp,
      closeTimestamp: trade.closeTimestamp,
    }));
  },
});

// Force close an active trade (emergency function)
export const forceCloseTrade = mutation({
  args: { tradeId: v.id("timedTrades") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const trade = await ctx.db.get(args.tradeId);
    if (!trade || trade.userId !== userId || trade.status !== "active") {
      throw new Error("Trade not found, not yours, or already completed");
    }

    // Force close as a loss
    const coinSymbol = trade.pair.split('-')[0].toLowerCase();
    const coin = await ctx.db
      .query("cryptoCoins")
      .withIndex("by_symbol", (q) => q.eq("symbol", coinSymbol))
      .first();
    
    const exitPrice = coin?.currentPrice || trade.entryPrice;

    await ctx.runMutation(internal.crypto.updateClosedTimedTrade, {
      tradeId: args.tradeId,
      exitPrice,
      profit: 0,
      isWin: false,
    });

    // Update user stats
    await ctx.runMutation(internal.users.updateUserStats, {
      userId,
      tradeData: {
        symbol: coinSymbol,
        profit: -trade.stake,
        volume: trade.stake,
        isWin: false,
      },
    });

    return { success: true, forceClosed: true };
  },
});
