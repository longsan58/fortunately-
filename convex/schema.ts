import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // from crypto.ts
  cryptoCoins: defineTable({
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
    lastUpdated: v.number(),
  })
    .index("by_symbol", ["symbol"])
    .index("by_market_cap_rank", ["marketCapRank"]),

  userBalances: defineTable({
    userId: v.id("users"),
    balance: v.number(),
  }).index("by_user", ["userId"]),

  userPortfolios: defineTable({
    userId: v.id("users"),
    symbol: v.string(),
    quantity: v.number(),
    averagePrice: v.number(),
    totalInvested: v.number(),
  }).index("by_user_and_symbol", ["userId", "symbol"]),

  trades: defineTable({
    userId: v.id("users"),
    symbol: v.string(),
    type: v.union(v.literal("buy"), v.literal("sell")),
    quantity: v.number(),
    price: v.number(),
    total: v.number(),
    timestamp: v.number(),
  }).index("by_user", ["userId"]),

  timedTrades: defineTable({
    userId: v.id("users"),
    pair: v.string(),
    direction: v.union(v.literal("Buy"), v.literal("Sell")),
    stake: v.number(),
    duration: v.number(),
    entryPrice: v.number(),
    exitPrice: v.optional(v.number()),
    profit: v.optional(v.number()),
    isWin: v.optional(v.boolean()),
    status: v.union(v.literal("active"), v.literal("closed")),
    openTimestamp: v.number(),
    closeTimestamp: v.optional(v.number()),
  }).index("by_user_and_status", ["userId", "status"]),

  // from users.ts
  userProfiles: defineTable({
    userId: v.id("users"),
    displayName: v.optional(v.string()),
    fullName: v.optional(v.string()),
    mobileNumber: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    country: v.optional(v.string()),
    address: v.optional(v.string()),
    bio: v.optional(v.string()),
    avatar: v.optional(v.string()),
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
    notificationSettings: v.object({
      email: v.boolean(),
      push: v.boolean(),
      sms: v.boolean(),
      priceAlerts: v.boolean(),
      tradeUpdates: v.boolean(),
    }),
    privacySettings: v.object({
      profileVisible: v.boolean(),
      portfolioVisible: v.boolean(),
      tradesVisible: v.boolean(),
    }),
    createdAt: v.number(),
    updatedAt: v.number(),
    isAdmin: v.optional(v.boolean()),
    loginHistory: v.optional(v.array(v.object({ date: v.number(), ip: v.string(), userAgent: v.string() }))),
    status: v.optional(v.union(v.literal("active"), v.literal("suspended"), v.literal("banned"))),
    kycStatus: v.optional(v.union(v.literal("verified"), v.literal("pending"), v.literal("unverified"), v.literal("rejected"))),
  }).index("by_user", ["userId"]),

  userStats: defineTable({
    userId: v.id("users"),
    totalTrades: v.number(),
    totalVolume: v.number(),
    totalProfit: v.number(),
    totalLoss: v.number(),
    winRate: v.number(),
    bestTrade: v.optional(v.object({
      symbol: v.string(),
      profit: v.number(),
      date: v.number(),
    })),
    worstTrade: v.optional(v.object({
      symbol: v.string(),
      loss: v.number(),
      date: v.number(),
    })),
    favoriteAssets: v.array(v.string()),
    tradingStreak: v.number(),
    lastTradeDate: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  userAchievements: defineTable({
    userId: v.id("users"),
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
    unlockedAt: v.number(),
  }).index("by_user", ["userId"]),

  userWatchlists: defineTable({
    userId: v.id("users"),
    name: v.string(),
    symbols: v.array(v.string()),
    isDefault: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  priceAlerts: defineTable({
    userId: v.id("users"),
    symbol: v.string(),
    targetPrice: v.number(),
    condition: v.union(v.literal("above"), v.literal("below")),
    isActive: v.boolean(),
    triggered: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
  
  deposits: defineTable({
    userId: v.id("users"),
    asset: v.string(),
    amount: v.number(),
    status: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  withdrawals: defineTable({
    userId: v.id("users"),
    asset: v.string(),
    amount: v.number(),
    address: v.string(),
    status: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Notifications
  notifications: defineTable({
    userId: v.id("users"),
    type: v.union(v.literal("transaction"), v.literal("security"), v.literal("system")),
    title: v.string(),
    message: v.string(),
    read: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Security and audit tables
  securityLogs: defineTable({
    userId: v.optional(v.id("users")),
    action: v.string(),
    details: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    timestamp: v.number(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
  }).index("by_user", ["userId"]).index("by_timestamp", ["timestamp"]),

  adminLogs: defineTable({
    adminId: v.id("users"),
    action: v.string(),
    targetUserId: v.optional(v.id("users")),
    details: v.optional(v.string()),
    timestamp: v.number(),
  }).index("by_admin", ["adminId"]).index("by_timestamp", ["timestamp"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
