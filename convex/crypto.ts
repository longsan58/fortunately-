import { query, mutation, action, internalMutation, internalAction, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api, internal } from "./_generated/api";

// Fetch crypto data from CoinGecko API
export const fetchCryptoData = action({
  args: {},
  handler: async (ctx) => {
    try {
      const response = await fetch(
        'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false'
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch crypto data');
      }
      
      const data = await response.json();
      
      // Store the data in our database
      for (const coin of data) {
        await ctx.runMutation(internal.crypto.updateCoinData, {
          coinId: coin.id,
          symbol: coin.symbol,
          name: coin.name,
          image: coin.image,
          currentPrice: coin.current_price,
          priceChangePercentage24h: coin.price_change_percentage_24h || 0,
          marketCap: coin.market_cap || 0,
          marketCapRank: coin.market_cap_rank || 0,
          totalVolume: coin.total_volume || 0,
          high24h: coin.high_24h,
          low24h: coin.low_24h,
        });
      }
      
      return { success: true, count: data.length };
    } catch (error) {
      console.error('Error fetching crypto data:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },
});

export const updateCoinData = internalMutation({
  args: {
    coinId: v.string(),
    symbol: v.string(),
    name: v.string(),
    image: v.string(),
    currentPrice: v.number(),
    priceChangePercentage24h: v.number(),
    marketCap: v.number(),
    marketCapRank: v.number(),
    totalVolume: v.number(),
    high24h: v.optional(v.number()),
    low24h: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("cryptoCoins")
      .withIndex("by_symbol", (q) => q.eq("symbol", args.symbol))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        currentPrice: args.currentPrice,
        priceChangePercentage24h: args.priceChangePercentage24h,
        marketCap: args.marketCap,
        marketCapRank: args.marketCapRank,
        totalVolume: args.totalVolume,
        high24h: args.high24h,
        low24h: args.low24h,
        lastUpdated: Date.now(),
      });
    } else {
      await ctx.db.insert("cryptoCoins", {
        coinId: args.coinId,
        symbol: args.symbol,
        name: args.name,
        image: args.image,
        currentPrice: args.currentPrice,
        priceChangePercentage24h: args.priceChangePercentage24h,
        marketCap: args.marketCap,
        marketCapRank: args.marketCapRank,
        totalVolume: args.totalVolume,
        high24h: args.high24h,
        low24h: args.low24h,
        lastUpdated: Date.now(),
      });
    }
  },
});

export const getTopCoins = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 10;
    return await ctx.db
      .query("cryptoCoins")
      .withIndex("by_market_cap_rank")
      .order("asc")
      .take(limit);
  },
});

export const getCoinBySymbol = query({
  args: { symbol: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("cryptoCoins")
      .withIndex("by_symbol", (q) => q.eq("symbol", args.symbol.toLowerCase()))
      .first();
  },
});

export const getUserBalance = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const balance = await ctx.db
      .query("userBalances")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return balance?.balance ?? 10000; // Default starting balance
  },
});

export const getUserPortfolio = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("userPortfolios")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();
  },
});

export const executeTrade = mutation({
  args: {
    symbol: v.string(),
    type: v.union(v.literal("buy"), v.literal("sell")),
    quantity: v.number(),
    price: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const total = args.quantity * args.price;
    let profit = 0;
    let isWin = false;

    // Get current balance
    let userBalance = await ctx.db
      .query("userBalances")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!userBalance) {
      // Create initial balance
      const newBalanceId = await ctx.db.insert("userBalances", {
        userId,
        balance: 10000,
      });
      userBalance = await ctx.db.get(newBalanceId);
      if (!userBalance) throw new Error("Failed to create user balance");
    }

    if (args.type === "buy") {
      if (userBalance.balance < total) {
        throw new Error("Insufficient balance");
      }

      // Update balance
      await ctx.db.patch(userBalance._id, {
        balance: userBalance.balance - total,
      });

      // Update portfolio
      const existingPosition = await ctx.db
        .query("userPortfolios")
        .withIndex("by_user_and_symbol", (q) => 
          q.eq("userId", userId).eq("symbol", args.symbol)
        )
        .first();

      if (existingPosition) {
        const newQuantity = existingPosition.quantity + args.quantity;
        const newTotalInvested = existingPosition.totalInvested + total;
        const newAveragePrice = newTotalInvested / newQuantity;

        await ctx.db.patch(existingPosition._id, {
          quantity: newQuantity,
          averagePrice: newAveragePrice,
          totalInvested: newTotalInvested,
        });
      } else {
        await ctx.db.insert("userPortfolios", {
          userId,
          symbol: args.symbol,
          quantity: args.quantity,
          averagePrice: args.price,
          totalInvested: total,
        });
      }
    } else {
      // Sell logic - Calculate profit/loss
      const existingPosition = await ctx.db
        .query("userPortfolios")
        .withIndex("by_user_and_symbol", (q) => 
          q.eq("userId", userId).eq("symbol", args.symbol)
        )
        .first();

      if (!existingPosition || existingPosition.quantity < args.quantity) {
        throw new Error("Insufficient holdings");
      }

      // Calculate profit/loss
      const soldValue = (args.quantity / existingPosition.quantity) * existingPosition.totalInvested;
      profit = total - soldValue;
      isWin = profit > 0;

      // Update balance
      await ctx.db.patch(userBalance._id, {
        balance: userBalance.balance + total,
      });

      // Update portfolio
      const newQuantity = existingPosition.quantity - args.quantity;
      if (newQuantity === 0) {
        await ctx.db.delete(existingPosition._id);
      } else {
        await ctx.db.patch(existingPosition._id, {
          quantity: newQuantity,
          totalInvested: existingPosition.totalInvested - soldValue,
        });
      }

      // Update user stats for sell trades (realized profit/loss)
      try {
        await ctx.runMutation(internal.users.updateUserStats, {
          userId,
          tradeData: {
            symbol: args.symbol,
            profit,
            volume: total,
            isWin,
          },
        });
      } catch (error) {
        console.warn("Failed to update user stats:", error);
      }
    }

    // Record the trade
    await ctx.db.insert("trades", {
      userId,
      symbol: args.symbol,
      type: args.type,
      quantity: args.quantity,
      price: args.price,
      total,
      timestamp: Date.now(),
    });

    return { 
      success: true, 
      profit: args.type === "sell" ? profit : undefined,
      isWin: args.type === "sell" ? isWin : undefined 
    };
  },
});

export const getUserTrades = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const limit = args.limit || 50;
    return await ctx.db
      .query("trades")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(limit);
  },
});

// Timed Trades Logic
export const placeTimedTrade = mutation({
  args: {
    pair: v.string(),
    direction: v.union(v.literal("Buy"), v.literal("Sell")),
    stake: v.number(),
    duration: v.number(), // in seconds
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    // Enhanced validation
    if (args.stake <= 0) {
      throw new Error("Stake amount must be greater than 0");
    }

    if (args.stake < 1) {
      throw new Error("Minimum stake amount is $1");
    }

    if (args.stake > 10000) {
      throw new Error("Maximum stake amount is $10,000");
    }

    if (args.duration < 30 || args.duration > 3600) {
      throw new Error("Trade duration must be between 30 seconds and 1 hour");
    }

    const activeTrade = await ctx.db
      .query("timedTrades")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "active"))
      .first();
    if (activeTrade) {
      throw new Error("An active trade is already in progress.");
    }

    const userBalance = await ctx.db
      .query("userBalances")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    
    if (!userBalance || userBalance.balance < args.stake) {
      throw new Error("Insufficient balance.");
    }

    await ctx.db.patch(userBalance._id, {
      balance: userBalance.balance - args.stake,
    });

    const coinSymbol = args.pair.split('-')[0].toLowerCase();
    const coin = await ctx.db
      .query("cryptoCoins")
      .withIndex("by_symbol", (q) => q.eq("symbol", coinSymbol))
      .first();
    
    if (!coin) {
      throw new Error(`Could not find data for ${coinSymbol}`);
    }
    const entryPrice = coin.currentPrice;

    const tradeId = await ctx.db.insert("timedTrades", {
      userId,
      pair: args.pair,
      direction: args.direction,
      stake: args.stake,
      duration: args.duration,
      entryPrice,
      status: "active",
      openTimestamp: Date.now(),
    });

    await ctx.scheduler.runAfter(args.duration * 1000, internal.crypto.closeTimedTrade, {
      tradeId,
    });

    return { tradeId };
  },
});

export const closeTimedTrade = internalAction({
  args: { tradeId: v.id("timedTrades") },
  handler: async (ctx, { tradeId }) => {
    const trade = await ctx.runQuery(internal.crypto.getTimedTradeById, { tradeId });
    if (!trade || trade.status !== 'active') {
      console.error("Trade not found or not active:", tradeId);
      return;
    }

    const coinSymbol = trade.pair.split('-')[0].toLowerCase();
    const coin = await ctx.runQuery(api.crypto.getCoinBySymbol, { symbol: coinSymbol });
    if (!coin) {
      console.error(`Could not find coin data for ${coinSymbol} to close trade ${tradeId}`);
      return;
    }
    const exitPrice = coin.currentPrice;

    const isWin = trade.direction === 'Buy' ? exitPrice > trade.entryPrice : exitPrice < trade.entryPrice;
    const profit = isWin ? trade.stake * 0.85 : 0;

    await ctx.runMutation(internal.crypto.updateClosedTimedTrade, {
      tradeId,
      exitPrice,
      profit,
      isWin,
    });

    // Update user stats
    try {
      await ctx.runMutation(internal.users.updateUserStats, {
        userId: trade.userId,
        tradeData: {
          symbol: coinSymbol,
          profit: isWin ? profit : -trade.stake,
          volume: trade.stake,
          isWin,
        },
      });
    } catch (error) {
      console.warn("Failed to update user stats:", error);
    }
  },
});

export const getTimedTradeById = internalQuery({
    args: { tradeId: v.id("timedTrades") },
    handler: async (ctx, { tradeId }) => {
        return await ctx.db.get(tradeId);
    }
});

export const updateClosedTimedTrade = internalMutation({
  args: {
    tradeId: v.id("timedTrades"),
    exitPrice: v.number(),
    profit: v.number(),
    isWin: v.boolean(),
  },
  handler: async (ctx, args) => {
    const trade = await ctx.db.get(args.tradeId);
    if (!trade) return;

    await ctx.db.patch(args.tradeId, {
      exitPrice: args.exitPrice,
      profit: args.profit,
      isWin: args.isWin,
      status: "closed",
      closeTimestamp: Date.now(),
    });

    if (args.isWin) {
      const userBalance = await ctx.db
        .query("userBalances")
        .withIndex("by_user", (q) => q.eq("userId", trade.userId))
        .first();
      
      if (userBalance) {
        await ctx.db.patch(userBalance._id, {
          balance: userBalance.balance + trade.stake + args.profit,
        });
      }
    }
  },
});

export const getActiveTimedTrade = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    return await ctx.db
      .query("timedTrades")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "active"))
      .first();
  },
});

export const getTimedTradesHistory = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const limit = args.limit || 50;
    return await ctx.db
      .query("timedTrades")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "closed"))
      .order("desc")
      .take(limit);
  },
});

export const getUserTradingStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const trades = await ctx.db
      .query("timedTrades")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "closed"))
      .collect();

    const totalTrades = trades.length;
    const winningTrades = trades.filter(t => t.isWin).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

    return { totalTrades, winningTrades, winRate: Math.round(winRate * 100) / 100 };
  },
});
