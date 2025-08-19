export interface CryptoCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap?: number | null;
  market_cap_rank?: number | null;
  fully_diluted_valuation?: number | null;
  total_volume?: number | null;
  volume_24h?: number | null;
  high_24h?: number | null;
  low_24h?: number | null;
  price_change_24h?: number | null;
  price_change_percentage_24h?: number | null;
  market_cap_change_24h?: number | null;
  market_cap_change_percentage_24h?: number | null;
  circulating_supply?: number | null;
  total_supply?: number | null;
  max_supply?: number | null;
  ath?: number | null;
  ath_change_percentage?: number | null;
  ath_date?: string | null;
  atl?: number | null;
  atl_change_percentage?: number | null;
  atl_date?: string | null;
  roi?: any;
  last_updated?: string;
}

export type SortKey = 'market_cap' | 'current_price' | 'price_change_percentage_24h';

export interface Order {
  price: number;
  amount: number;
  total: number;
}

export interface Trade {
  id: string;
  time?: string;
  price?: number;
  amount?: number;
  type?: 'buy' | 'sell';
  // Admin dashboard specific fields
  userId?: string;
  pair?: string;
  direction?: 'Buy' | 'Sell';
  stake?: number;
  pnl?: number;
  status?: 'Win' | 'Loss';
  endTime?: string;
}

export type KYCStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type UserStatus = 'active' | 'suspended' | 'banned';

export type DepositNetwork = 'TRC20' | 'ERC20' | 'BTC';

export interface Notification {
  id: string;
  type: 'transaction' | 'security' | 'system';
  title: string;
  message: string;
  date: string;
  read: boolean;
}

export interface LoginHistory {
  date: string;
  ip: string;
  userAgent: string;
}

export interface Transaction {
  id: string;
  userId?: string;
  type: 'Deposit' | 'Withdrawal' | 'Trade' | 'transfer' | 'exchange';
  amount: number;
  details: string;
  date: string;
  status?: 'completed' | 'pending' | 'failed';
  asset?: string;
  fee?: number;
  senderAddress?: string;
  withdrawalAddress?: string;
  transactionId?: string;
}

export interface DepositData {
  amount: number;
  asset: string;
  network: string;
  senderAddress?: string;
  transactionId?: string;
  screenshot?: File;
}

export interface WithdrawalData {
  amount: number;
  asset: string;
  address: string;
  fundPassword?: string;
}

export interface WalletAsset {
  symbol: string;
  name: string;
  balance: number;
  value: number;
  icon: string;
  usdValue?: number;
  percentage?: number;
  color?: string;
}

export interface SharedIpInfo {
  ipAddress: string;
  userNames: string[];
}

export interface Device {
  id: string;
  type: 'desktop' | 'mobile';
  os: string;
  browser: string;
  ip: string;
  location: string;
  lastSeen: string;
  isCurrent: boolean;
}

export interface User {
  uid: string;
  name: string;
  email?: string;
  photoURL?: string;
  kycStatus: KYCStatus;
  status?: UserStatus;
  isAdmin?: boolean;
  fullName?: string;
  mobileNumber?: string;
  dateOfBirth?: string;
  country?: string;
  address?: string;
  referralCode?: string;
  accountPoints?: number;
  notifications?: Notification[];
  loginHistory?: LoginHistory[];
  transactions?: Transaction[];
  fundPassword?: string;
  hasFundPassword?: boolean;
  twoFactorEnabled?: boolean;
  has2FA?: boolean;
  portfolio?: {
    balance: number;
    assets?: {
      [key: string]: {
        amount: number;
        value: number;
      };
    };
  };
}

export interface ActiveTradeState {
  pair: string;
  direction: 'Buy' | 'Sell';
  stake: number;
  entryPrice: number;
  expectedProfit: number;
  settlementDuration: number;
  profitPercentage: number;
  commissionPercentage: number;
}

export interface TradeResultState {
  outcome: 'Win' | 'Loss';
  pnl: number;
  stake: number;
  profitPercentage: number;
}

export interface ChartDataPoint {
  name: string;
  price: number;
  volume: number;
  open: number;
  close: number;
  high?: number;
  low?: number;
}

export interface PlaceOrderDetails {
  pair: string;
  direction: 'Buy' | 'Sell';
  stake: number;
  settlementDuration: number;
  profitPercentage: number;
  commissionPercentage: number;
  startTime?: string;
}

export interface MarketTrade {
  id: string;
  time: string;
  price: number;
  amount: number;
  direction: 'Buy' | 'Sell';
}
