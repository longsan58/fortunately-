import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Validation helpers
const validateEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validateMobileNumber = (mobile: string): boolean => {
  return /^\+?[\d\s\-\(\)]{10,}$/.test(mobile);
};

const validateName = (name: string): boolean => {
  return name.trim().length >= 2 && name.trim().length <= 100;
};

// User Profile Management
export const getUserProfile = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    const targetUserId = args.userId || currentUserId;
    
    if (!targetUserId) return null;

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", targetUserId))
      .first();

    const user = await ctx.db.get(targetUserId);
    
    return {
      ...profile,
      user: user ? {
        _id: user._id,
        name: user.name,
        email: user.email,
        image: user.image,
      } : null,
    };
  },
});

export const updateProfileDetails = mutation({
  args: {
    name: v.optional(v.string()),
    fullName: v.optional(v.string()),
    mobileNumber: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    country: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    if (args.name) {
      await ctx.db.patch(userId, { name: args.name });
    }

    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const profileData: {
      displayName?: string;
      fullName?: string;
      mobileNumber?: string;
      dateOfBirth?: string;
      country?: string;
      address?: string;
      updatedAt: number;
    } = { updatedAt: Date.now() };

    if (args.name !== undefined) profileData.displayName = args.name;
    if (args.fullName !== undefined) profileData.fullName = args.fullName;
    if (args.mobileNumber !== undefined) profileData.mobileNumber = args.mobileNumber;
    if (args.dateOfBirth !== undefined) profileData.dateOfBirth = args.dateOfBirth;
    if (args.country !== undefined) profileData.country = args.country;
    if (args.address !== undefined) profileData.address = args.address;

    if (existingProfile) {
      await ctx.db.patch(existingProfile._id, profileData);
    } else {
      throw new Error("User profile not found.");
    }
  },
});

export const performPostSignUpActions = mutation({
  args: { 
    name: v.string(),
    mobileNumber: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    country: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated, cannot perform post sign up actions.");
    }

    // Validate required fields
    if (!args.name || args.name.trim().length < 2) {
      throw new Error("Full name must be at least 2 characters long.");
    }

    if (args.mobileNumber && !/^\+?[\d\s\-\(\)]{10,}$/.test(args.mobileNumber)) {
      throw new Error("Please enter a valid mobile number.");
    }

    await ctx.db.patch(userId, { name: args.name.trim() });

    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!existingProfile) {
      const now = Date.now();
      await ctx.db.insert("userProfiles", {
        userId,
        displayName: args.name.trim(),
        fullName: args.name.trim(),
        mobileNumber: args.mobileNumber?.trim(),
        dateOfBirth: args.dateOfBirth,
        country: args.country,
        address: args.address?.trim(),
        createdAt: now,
        updatedAt: now,
        notificationSettings: {
          email: true,
          push: true,
          sms: false,
          priceAlerts: true,
          tradeUpdates: true,
        },
        privacySettings: {
          profileVisible: true,
          portfolioVisible: false,
          tradesVisible: false,
        },
        isAdmin: false,
        loginHistory: [],
        status: "active",
        kycStatus: "unverified",
      });

      // Create initial balance for new user
      await ctx.db.insert("userBalances", {
        userId,
        balance: 10000, // Starting balance
      });
    }
  },
});

export const recordLogin = mutation({
    args: { userAgent: v.string(), ip: v.string() },
    handler: async (ctx, { userAgent, ip }) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) return;

        const profile = await ctx.db
            .query("userProfiles")
            .withIndex("by_user", (q) => q.eq("userId", userId))
            .first();

        if (profile) {
            const loginHistory = profile.loginHistory ?? [];
            loginHistory.unshift({ date: Date.now(), ip, userAgent });
            await ctx.db.patch(profile._id, {
                loginHistory: loginHistory.slice(0, 20), // Keep last 20 logins
            });

            // Log security event
            await ctx.db.insert("securityLogs", {
                userId,
                action: "user_login",
                details: `Login from ${ip}`,
                ipAddress: ip,
                userAgent,
                timestamp: Date.now(),
                severity: "low",
            });
        }
    },
});

export const updateUserProfile = mutation({
  args: {
    displayName: v.optional(v.string()),
    bio: v.optional(v.string()),
    avatar: v.optional(v.string()),
    country: v.optional(v.string()),
    timezone: v.optional(v.string()),
    tradingExperience: v.optional(v.union(
      v.literal("beginner"),
      v.literal("intermediate"),
      v.literal("advanced"),
      v.literal("expert")
    )),
    riskTolerance: v.optional(v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    )),
    preferredCurrencies: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const now = Date.now();
    const profileData = {
      ...args,
      updatedAt: now,
    };

    if (existingProfile) {
      await ctx.db.patch(existingProfile._id, profileData);
      return existingProfile._id;
    } else {
      return await ctx.db.insert("userProfiles", {
        userId,
        ...profileData,
        createdAt: now,
        notificationSettings: {
          email: true,
          push: true,
          sms: false,
          priceAlerts: true,
          tradeUpdates: true,
        },
        privacySettings: {
          profileVisible: true,
          portfolioVisible: false,
          tradesVisible: false,
        },
      });
    }
  },
});

// ... rest of the file is the same as user provided ...
export const updateNotificationSettings = mutation({
  args: {
    email: v.boolean(),
    push: v.boolean(),
    sms: v.boolean(),
    priceAlerts: v.boolean(),
    tradeUpdates: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (profile) {
      await ctx.db.patch(profile._id, {
        notificationSettings: args,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("userProfiles", {
        userId,
        notificationSettings: args,
        privacySettings: {
          profileVisible: true,
          portfolioVisible: false,
          tradesVisible: false,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const updatePrivacySettings = mutation({
  args: {
    profileVisible: v.boolean(),
    portfolioVisible: v.boolean(),
    tradesVisible: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (profile) {
      await ctx.db.patch(profile._id, {
        privacySettings: args,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("userProfiles", {
        userId,
        privacySettings: args,
        notificationSettings: {
          email: true,
          push: true,
          sms: false,
          priceAlerts: true,
          tradeUpdates: true,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

// User Statistics
export const getUserStats = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    const targetUserId = args.userId || currentUserId;
    
    if (!targetUserId) return null;

    return await ctx.db
      .query("userStats")
      .withIndex("by_user", (q) => q.eq("userId", targetUserId))
      .first();
  },
});

export const updateUserStats = internalMutation({
  args: {
    userId: v.id("users"),
    tradeData: v.object({
      symbol: v.string(),
      profit: v.number(),
      volume: v.number(),
      isWin: v.boolean(),
    }),
  },
  handler: async (ctx, args) => {
    const existingStats = await ctx.db
      .query("userStats")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    const now = Date.now();
    const { symbol, profit, volume, isWin } = args.tradeData;

    if (existingStats) {
      const newTotalTrades = existingStats.totalTrades + 1;
      const newTotalVolume = existingStats.totalVolume + volume;
      const newTotalProfit = existingStats.totalProfit + (profit > 0 ? profit : 0);
      const newTotalLoss = existingStats.totalLoss + (profit < 0 ? Math.abs(profit) : 0);
      const newWinRate = ((existingStats.winRate * existingStats.totalTrades) + (isWin ? 1 : 0)) / newTotalTrades;

      const bestTrade = !existingStats.bestTrade || profit > existingStats.bestTrade.profit
        ? { symbol, profit, date: now }
        : existingStats.bestTrade;

      const worstTrade = !existingStats.worstTrade || profit < -existingStats.worstTrade.loss
        ? { symbol, loss: Math.abs(profit), date: now }
        : existingStats.worstTrade;

      // Update favorite assets
      const favoriteAssets = [...existingStats.favoriteAssets];
      if (!favoriteAssets.includes(symbol)) {
        favoriteAssets.push(symbol);
      }

      await ctx.db.patch(existingStats._id, {
        totalTrades: newTotalTrades,
        totalVolume: newTotalVolume,
        totalProfit: newTotalProfit,
        totalLoss: newTotalLoss,
        winRate: newWinRate,
        bestTrade,
        worstTrade,
        favoriteAssets,
        lastTradeDate: now,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("userStats", {
        userId: args.userId,
        totalTrades: 1,
        totalVolume: volume,
        totalProfit: profit > 0 ? profit : 0,
        totalLoss: profit < 0 ? Math.abs(profit) : 0,
        winRate: isWin ? 1 : 0,
        bestTrade: profit > 0 ? { symbol, profit, date: now } : undefined,
        worstTrade: profit < 0 ? { symbol, loss: Math.abs(profit), date: now } : undefined,
        favoriteAssets: [symbol],
        tradingStreak: isWin ? 1 : 0,
        lastTradeDate: now,
        updatedAt: now,
      });
    }
  },
});

// User Achievements
export const getUserAchievements = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    const targetUserId = args.userId || currentUserId;
    
    if (!targetUserId) return [];

    return await ctx.db
      .query("userAchievements")
      .withIndex("by_user", (q) => q.eq("userId", targetUserId))
      .order("desc")
      .collect();
  },
});

export const unlockAchievement = mutation({
  args: {
    achievementId: v.string(),
    title: v.string(),
    description: v.string(),
    category: v.union(
      v.literal("trading"),
      v.literal("profit"),
      v.literal("volume"),
      v.literal("streak"),
      v.literal("milestone")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const existing = await ctx.db
      .query("userAchievements")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("achievementId"), args.achievementId))
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("userAchievements", {
      userId,
      ...args,
      unlockedAt: Date.now(),
    });
  },
});

// Watchlists
export const getUserWatchlists = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("userWatchlists")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const createWatchlist = mutation({
  args: {
    name: v.string(),
    symbols: v.array(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const now = Date.now();
    return await ctx.db.insert("userWatchlists", {
      userId,
      name: args.name,
      symbols: args.symbols,
      isDefault: args.isDefault || false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateWatchlist = mutation({
  args: {
    watchlistId: v.id("userWatchlists"),
    name: v.optional(v.string()),
    symbols: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const watchlist = await ctx.db.get(args.watchlistId);
    if (!watchlist || watchlist.userId !== userId) {
      throw new Error("Watchlist not found or access denied");
    }

    const updateData: any = { updatedAt: Date.now() };
    if (args.name !== undefined) updateData.name = args.name;
    if (args.symbols !== undefined) updateData.symbols = args.symbols;

    await ctx.db.patch(args.watchlistId, updateData);
  },
});

export const deleteWatchlist = mutation({
  args: { watchlistId: v.id("userWatchlists") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const watchlist = await ctx.db.get(args.watchlistId);
    if (!watchlist || watchlist.userId !== userId) {
      throw new Error("Watchlist not found or access denied");
    }

    await ctx.db.delete(args.watchlistId);
  },
});

// Price Alerts
export const getUserPriceAlerts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("priceAlerts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const createPriceAlert = mutation({
  args: {
    symbol: v.string(),
    targetPrice: v.number(),
    condition: v.union(v.literal("above"), v.literal("below")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    return await ctx.db.insert("priceAlerts", {
      userId,
      symbol: args.symbol,
      targetPrice: args.targetPrice,
      condition: args.condition,
      isActive: true,
      triggered: false,
      createdAt: Date.now(),
    });
  },
});

export const togglePriceAlert = mutation({
  args: {
    alertId: v.id("priceAlerts"),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const alert = await ctx.db.get(args.alertId);
    if (!alert || alert.userId !== userId) {
      throw new Error("Price alert not found or access denied");
    }

    await ctx.db.patch(args.alertId, {
      isActive: args.isActive,
    });
  },
});

export const deletePriceAlert = mutation({
  args: { alertId: v.id("priceAlerts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("User not authenticated");

    const alert = await ctx.db.get(args.alertId);
    if (!alert || alert.userId !== userId) {
      throw new Error("Price alert not found or access denied");
    }

    await ctx.db.delete(args.alertId);
  },
});

// User Search and Discovery
export const searchUsers = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 10;
    
    // Get all user profiles that are visible
    const profiles = await ctx.db
      .query("userProfiles")
      .filter((q) => q.eq(q.field("privacySettings.profileVisible"), true))
      .take(100); // Take more to filter locally

    const results = [];
    for (const profile of profiles) {
      if (results.length >= limit) break;
      
      const user = await ctx.db.get(profile.userId);
      if (!user) continue;

      const searchText = `${user.name || ''} ${profile.displayName || ''} ${user.email || ''}`.toLowerCase();
      if (searchText.includes(args.query.toLowerCase())) {
        results.push({
          userId: profile.userId,
          name: user.name,
          displayName: profile.displayName,
          avatar: profile.avatar,
          tradingExperience: profile.tradingExperience,
        });
      }
    }

    return results;
  },
});

export const getTopTraders = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 10;
    
    const stats = await ctx.db
      .query("userStats")
      .order("desc")
      .take(50);

    const topTraders = [];
    for (const stat of stats) {
      if (topTraders.length >= limit) break;
      
      const profile = await ctx.db
        .query("userProfiles")
        .withIndex("by_user", (q) => q.eq("userId", stat.userId))
        .first();

      if (profile?.privacySettings?.profileVisible) {
        const user = await ctx.db.get(stat.userId);
        if (user) {
          topTraders.push({
            userId: stat.userId,
            name: user.name,
            displayName: profile.displayName,
            avatar: profile.avatar,
            totalProfit: stat.totalProfit,
            winRate: stat.winRate,
            totalTrades: stat.totalTrades,
          });
        }
      }
    }

    return topTraders.sort((a, b) => b.totalProfit - a.totalProfit);
  },
});

export const logSecurityEvent = mutation({
  args: {
    action: v.string(),
    details: v.optional(v.string()),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    
    await ctx.db.insert("securityLogs", {
      userId: userId || undefined,
      action: args.action,
      details: args.details,
      timestamp: Date.now(),
      severity: args.severity,
    });
  },
});
