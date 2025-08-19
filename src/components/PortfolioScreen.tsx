import React, { useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  Settings,
  History,
  Copy,
  CheckCircle,
  AlertCircle,
  Upload,
  X,
  Loader,
  Wallet,
  DollarSign,
  CreditCard,
  Repeat,
  Send,
} from "../components/Icons";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import QRCode from "react-qr-code";
import { useAuth } from "../contexts/AuthContext";
import type {
  Transaction,
  DepositData,
  WithdrawalData,
  WalletAsset,
} from "../types";

// Mock wallet address and asset prices
const WALLET_ADDRESS = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
const ASSET_PRICES: { [key: string]: number } = {
  BTC: 69000.5,
  ETH: 3800.75,
  USDT: 1.0,
  BNB: 275.25,
};

const ASSET_COLORS: { [key: string]: string } = {
  BTC: "#F7931A",
  ETH: "#627EEA",
  USDT: "#26A17B",
  BNB: "#F3BA2F",
};

export default function WalletScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoggedIn } = useAuth();
  const [view, setView] = useState<"main" | "deposit" | "withdraw" | "history">(
    (location.state as any)?.view || "main",
  );

  // Redirect if not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">
            Authentication Required
          </h2>
          <p className="text-muted-foreground mb-4">
            Please log in to access your wallet.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Show loading if user data not available
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const renderView = () => {
    switch (view) {
      case "deposit":
        return <DepositView onBack={() => setView("main")} />;
      case "withdraw":
        return <WithdrawView onBack={() => setView("main")} />;
      case "history":
        return <HistoryView onBack={() => setView("main")} />;
      default:
        return <WalletView onViewChange={setView} />;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {renderView()}
    </div>
  );
}

// Main Wallet View Component
const WalletView: React.FC<{
  onViewChange: (view: "deposit" | "withdraw" | "history") => void;
}> = ({ onViewChange }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const assetEntries: [string, { amount: number }][] = Object.entries(user!.portfolio?.assets || {});

  // Calculate total portfolio value
  const totalPortfolioValue = assetEntries.reduce(
    (total, [symbol, asset]) => {
      return (
        total + asset.amount * (ASSET_PRICES[symbol] || 0)
      );
    },
    0,
  );

  // Prepare chart data
  const chartData: WalletAsset[] = assetEntries
  .filter(([_, asset]) => asset.amount > 0)
  .map(
    ([symbol, asset]) => {
      const value = asset.amount * (ASSET_PRICES[symbol] || 0);
      return {
        symbol,
        name:
          symbol === "USDT"
            ? "Tether"
            : symbol === "BTC"
              ? "Bitcoin"
              : symbol === "ETH"
                ? "Ethereum"
                : symbol,
        balance: asset.amount,
        value: value,
        icon: "",
        usdValue: value,
        percentage: totalPortfolioValue > 0 ? (value / totalPortfolioValue) * 100 : 0,
        color: ASSET_COLORS[symbol] || "#8884d8",
      };
    },
  );

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Wallet className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-semibold">Wallet</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onViewChange("history")}
            className="p-2 hover:bg-secondary rounded-lg transition-colors"
          >
            <History className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate("/security")}
            className="p-2 hover:bg-secondary rounded-lg transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Portfolio Overview */}
      <div className="p-4">
        <div className="bg-card rounded-lg p-6 border border-border">
          <div className="text-center mb-6">
            <h2 className="text-sm text-muted-foreground mb-1">
              Total Balance
            </h2>
            <div className="text-3xl font-bold text-foreground">
              $
              {totalPortfolioValue.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>

          {/* Pie Chart */}
          <div className="h-48 mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="usdValue"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [
                    `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    "Value",
                  ]}
                   contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-4 gap-3">
            <button
              onClick={() => onViewChange("deposit")}
              className="flex flex-col items-center gap-2 p-3 bg-secondary hover:bg-primary/10 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 bg-success/10 rounded-full flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-success" />
              </div>
              <span className="text-xs font-medium">Deposit</span>
            </button>

            <button
              onClick={() => onViewChange("withdraw")}
              className="flex flex-col items-center gap-2 p-3 bg-secondary hover:bg-primary/10 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 bg-destructive/10 rounded-full flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-destructive" />
              </div>
              <span className="text-xs font-medium">Withdraw</span>
            </button>

            <button
              onClick={() => {}}
              className="flex flex-col items-center gap-2 p-3 bg-secondary hover:bg-primary/10 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <Send className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xs font-medium">Transfer</span>
            </button>

            <button
              onClick={() => {}}
              className="flex flex-col items-center gap-2 p-3 bg-secondary hover:bg-primary/10 rounded-lg transition-colors"
            >
              <div className="w-10 h-10 bg-yellow-500/10 rounded-full flex items-center justify-center">
                <Repeat className="w-5 h-5 text-yellow-500" />
              </div>
              <span className="text-xs font-medium">Exchange</span>
            </button>
          </div>
        </div>
      </div>

      {/* Assets List */}
      <div className="px-4 pb-4">
        <div className="bg-card rounded-lg overflow-hidden border border-border">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold">Your Assets</h3>
          </div>
          <div className="divide-y divide-border">
            {chartData.map((asset) => (
              <div
                key={asset.symbol}
                className="p-4 hover:bg-secondary transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm"
                      style={{ backgroundColor: asset.color }}
                    >
                      {asset.symbol.slice(0, 3)}
                    </div>
                    <div>
                      <div className="font-medium">{asset.symbol}</div>
                      <div className="text-sm text-muted-foreground">
                        {asset.name}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">
                      {asset.balance.toLocaleString("en-US", {
                        minimumFractionDigits: 4,
                        maximumFractionDigits: 6,
                      })}{" "}
                      {asset.symbol}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      $
                      {(asset.usdValue ?? 0).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      ({(asset.percentage ?? 0).toFixed(1)}%)
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

// Deposit View Component
const DepositView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { deposit, isLoading } = useAuth();
  const [formData, setFormData] = useState<DepositData>({
    asset: "USDT",
    amount: 0,
    network: "TRC20",
    senderAddress: "",
    transactionId: "",
    screenshot: undefined,
  });
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(WALLET_ADDRESS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || formData.amount <= 0) {
      setStatus({ type: "error", message: "Please enter a valid amount." });
      return;
    }
    if (!formData.senderAddress) {
      setStatus({ type: "error", message: "Please enter sender address." });
      return;
    }

    try {
      await deposit(formData);
      setStatus({
        type: "success",
        message: "Deposit request submitted successfully!",
      });
      setFormData({
        ...formData,
        amount: 0,
        senderAddress: "",
        transactionId: "",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to submit deposit request.",
      });
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-border">
        <button
          onClick={onBack}
          className="p-2 hover:bg-secondary rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-semibold">Deposit</h1>
      </div>

      <div className="p-4 space-y-6">
        {/* QR Code Section */}
        <div className="bg-card rounded-lg p-6 border border-border">
          <h2 className="text-lg font-semibold mb-4 text-center">
            Deposit Address
          </h2>
          <div className="flex justify-center mb-4">
            <div className="bg-white p-4 rounded-lg">
              <QRCode value={WALLET_ADDRESS} size={160} />
            </div>
          </div>
          <div className="bg-secondary rounded-lg p-3 flex items-center gap-2">
            <span className="flex-1 text-sm font-mono break-all">
              {WALLET_ADDRESS}
            </span>
            <button
              onClick={handleCopy}
              className="p-2 hover:bg-card rounded-lg transition-colors"
            >
              {copied ? (
                <CheckCircle className="w-4 h-4 text-success" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Deposit Form */}
        <div className="bg-card rounded-lg p-6 border border-border">
          <h2 className="text-lg font-semibold mb-4">Deposit Details</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Asset</label>
              <select
                value={formData.asset}
                onChange={(e) =>
                  setFormData({ ...formData, asset: e.target.value })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="USDT">USDT - Tether</option>
                <option value="BTC">BTC - Bitcoin</option>
                <option value="ETH">ETH - Ethereum</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Amount</label>
              <input
                type="number"
                step="0.000001"
                value={formData.amount || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amount: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter amount"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Sender Address
              </label>
              <input
                type="text"
                value={formData.senderAddress}
                onChange={(e) =>
                  setFormData({ ...formData, senderAddress: e.target.value })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter your wallet address"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Transaction ID (Optional)
              </label>
              <input
                type="text"
                value={formData.transactionId}
                onChange={(e) =>
                  setFormData({ ...formData, transactionId: e.target.value })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter transaction hash"
              />
            </div>

            {status && (
              <div
                className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                  status.type === "success"
                    ? "bg-success/10 text-success"
                    : "bg-destructive/10 text-destructive"
                }`}
              >
                {status.type === "success" ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {status.message}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader className="w-4 h-4 animate-spin" /> : null}
              {isLoading ? "Submitting..." : "Submit Deposit"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

// Withdraw View Component
const WithdrawView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { user, withdraw, isLoading } = useAuth();
  const [formData, setFormData] = useState<WithdrawalData>({
    asset: "USDT",
    amount: 0,
    address: "",
    fundPassword: "",
  });
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || formData.amount <= 0) {
      setStatus({ type: "error", message: "Please enter a valid amount." });
      return;
    }
    if (!formData.address) {
      setStatus({ type: "error", message: "Please enter withdrawal address." });
      return;
    }
    if (!formData.fundPassword) {
      setStatus({ type: "error", message: "Please enter fund password." });
      return;
    }

    try {
      await withdraw(formData);
      setStatus({
        type: "success",
        message: "Withdrawal request submitted successfully!",
      });
      setFormData({ ...formData, amount: 0, address: "", fundPassword: "" });
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to submit withdrawal request.",
      });
    }
  };

  const fee = formData.amount * 0.001; // 0.1% fee
  const netAmount = formData.amount - fee;

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-border">
        <button
          onClick={onBack}
          className="p-2 hover:bg-secondary rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-semibold">Withdraw</h1>
      </div>

      <div className="p-4">
        <div className="bg-card rounded-lg p-6 border border-border">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Asset</label>
              <select
                value={formData.asset}
                onChange={(e) =>
                  setFormData({ ...formData, asset: e.target.value })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="USDT">USDT - Tether</option>
                <option value="BTC">BTC - Bitcoin</option>
                <option value="ETH">ETH - Ethereum</option>
              </select>
              <div className="text-xs text-muted-foreground mt-1">
                Available:{" "}
                {user?.portfolio?.assets?.[formData.asset]?.amount.toFixed(6) ||
                  "0.000000"}{" "}
                {formData.asset}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Withdrawal Address
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter destination address"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Amount</label>
              <input
                type="number"
                step="0.000001"
                value={formData.amount || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amount: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter amount"
                required
              />
              {formData.amount > 0 && (
                <div className="text-xs text-muted-foreground mt-1 space-y-1">
                  <div>
                    Fee (0.1%): {fee.toFixed(6)} {formData.asset}
                  </div>
                  <div>
                    You will receive: {netAmount.toFixed(6)} {formData.asset}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Fund Password
              </label>
              <input
                type="password"
                value={formData.fundPassword}
                onChange={(e) =>
                  setFormData({ ...formData, fundPassword: e.target.value })
                }
                className="w-full p-3 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter fund password (demo: 123456 or password)"
                required
              />
              <div className="text-xs text-muted-foreground mt-1">
                For demo: use "123456" or your login password.
              </div>
            </div>

            {status && (
              <div
                className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                  status.type === "success"
                    ? "bg-success/10 text-success"
                    : "bg-destructive/10 text-destructive"
                }`}
              >
                {status.type === "success" ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                {status.message}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-destructive hover:bg-destructive/90 disabled:opacity-50 text-destructive-foreground py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader className="w-4 h-4 animate-spin" /> : null}
              {isLoading ? "Processing..." : "Submit Withdrawal"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

// History View Component
const HistoryView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<
    "all" | "deposit" | "withdrawal" | "transfer" | "exchange"
  >("all");
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);

  const filteredTransactions = useMemo(() => {
    if (!user?.transactions) return [];
    if (activeTab === "all") return user.transactions;
    return user.transactions.filter((tx) => tx.type.toLowerCase() === activeTab);
  }, [user?.transactions, activeTab]);

  const getStatusIcon = (status: Transaction["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-success" />;
      case "pending":
        return <Loader className="w-4 h-4 text-yellow-500 animate-spin" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getTypeIcon = (type: Transaction["type"]) => {
    switch (type) {
      case "Deposit":
        return <ArrowDownLeft className="w-4 h-4 text-success" />;
      case "Withdrawal":
        return <ArrowUpRight className="w-4 h-4 text-destructive" />;
      case "transfer":
        return <ArrowUpRight className="w-4 h-4 text-primary" />;
      case "exchange":
        return <RotateCcw className="w-4 h-4 text-yellow-500" />;
      default:
        return null;
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-border">
        <button
          onClick={onBack}
          className="p-2 hover:bg-secondary rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-semibold">Transaction History</h1>
      </div>

      {/* Tabs */}
      <div className="px-4 py-2">
        <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {[
            { key: "all", label: "All" },
            { key: "deposit", label: "Deposit" },
            { key: "withdrawal", label: "Withdrawal" },
            { key: "transfer", label: "Transfer" },
            { key: "exchange", label: "Exchange" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction List */}
      <div className="px-4 pb-4">
        <div className="bg-card rounded-lg overflow-hidden border border-border">
          {filteredTransactions.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No transactions found
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  onClick={() => setSelectedTransaction(transaction)}
                  className="p-4 hover:bg-secondary cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getTypeIcon(transaction.type)}
                      <div>
                        <div className="font-medium capitalize">
                          {transaction.type}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(transaction.date).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-medium ${transaction.amount < 0 ? 'text-destructive' : 'text-success'}`}>
                        {transaction.amount < 0 ? "" : "+"}
                        {transaction.amount} {transaction.asset}
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        {getStatusIcon(transaction.status)}
                        <span className="text-sm text-muted-foreground capitalize">
                          {transaction.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transaction Detail Modal */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedTransaction(null)}
        >
          <div
            className="bg-card rounded-lg w-full max-w-md shadow-2xl border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold">Transaction Details</h2>
              <button
                onClick={() => setSelectedTransaction(null)}
                className="p-2 hover:bg-secondary rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID</span>
                <span className="font-mono text-sm break-all">
                  {selectedTransaction.id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <span className="capitalize">{selectedTransaction.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span>
                  {selectedTransaction.amount} {selectedTransaction.asset}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <div className="flex items-center gap-1">
                  {getStatusIcon(selectedTransaction.status)}
                  <span className="capitalize">
                    {selectedTransaction.status}
                  </span>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span>
                  {new Date(selectedTransaction.date).toLocaleString()}
                </span>
              </div>
              {selectedTransaction.fee && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fee</span>
                  <span>
                    {selectedTransaction.fee} {selectedTransaction.asset}
                  </span>
                </div>
              )}
              {selectedTransaction.senderAddress && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">From</span>
                  <span className="font-mono text-sm break-all">
                    {selectedTransaction.senderAddress}
                  </span>
                </div>
              )}
              {selectedTransaction.withdrawalAddress && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">To</span>
                  <span className="font-mono text-sm break-all">
                    {selectedTransaction.withdrawalAddress}
                  </span>
                </div>
              )}
              {selectedTransaction.transactionId && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TX Hash</span>
                  <span className="font-mono text-sm break-all">
                    {selectedTransaction.transactionId}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
