import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useTrading } from '../contexts/TradingContext.tsx';
import { TrendingUp, TrendingDown, Wallet, Activity, PieChart, Bell, ArrowUpRight, ArrowDownRight, Sparkles } from '../components/Icons.tsx';
import ActiveTradeModal from '../components/ActiveTradeModal.tsx';
import TradeResultModal from '../components/TradeResultModal.tsx';

const HomeScreen = () => {
  const { user } = useAuth();
  const { activeTrade, tradeResult, timeLeft, clearTradeResult } = useTrading();
  const navigate = useNavigate();

  // Fetch crypto data from Convex
  const topCoins = useQuery(api.crypto.getTopCoins, { limit: 10 });
  const userBalance = useQuery(api.crypto.getUserBalance);
  const userStats = useQuery(api.users.getUserStats, {});

  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const balance = userBalance || 0;
  const stats = userStats || { totalTrades: 0, winRate: 0, totalProfit: 0 };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{greeting}</h1>
            <p className="text-muted-foreground">{user.name}</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/profile')}
              className="relative p-2 rounded-full hover:bg-secondary"
            >
              <Bell size={24} className="text-muted-foreground" />
              {user.notifications && user.notifications.filter(n => !n.read).length > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {user.notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>
            <img 
              src={user.photoURL || `https://api.dicebear.com/8.x/initials/svg?seed=${user.name}`}
              alt="Profile" 
              className="w-10 h-10 rounded-full border-2 border-secondary cursor-pointer"
              onClick={() => navigate('/profile')}
            />
          </div>
        </div>
      </div>

      {/* Balance Card */}
      <div className="p-4">
        <div className="bg-gradient-to-r from-primary to-primary/80 rounded-2xl p-6 text-primary-foreground">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-primary-foreground/80 text-sm">Total Balance</p>
              <h2 className="text-3xl font-bold">${balance.toFixed(2)}</h2>
            </div>
            <Wallet size={32} className="text-primary-foreground/80" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Link 
              to="/portfolio" 
              className="bg-primary-foreground/10 rounded-lg p-3 flex items-center gap-2 hover:bg-primary-foreground/20 transition-colors"
            >
              <PieChart size={20} />
              <span className="text-sm font-medium">Portfolio</span>
            </Link>
            <Link 
              to="/history" 
              className="bg-primary-foreground/10 rounded-lg p-3 flex items-center gap-2 hover:bg-primary-foreground/20 transition-colors"
            >
              <Activity size={20} />
              <span className="text-sm font-medium">History</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Trading Stats */}
      <div className="px-4 mb-6">
        <h3 className="text-lg font-semibold mb-3">Trading Overview</h3>
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-card rounded-lg p-4 border border-border">
            <p className="text-muted-foreground text-xs">Total Trades</p>
            <p className="text-xl font-bold">{stats.totalTrades}</p>
          </div>
          <div className="bg-card rounded-lg p-4 border border-border">
            <p className="text-muted-foreground text-xs">Win Rate</p>
            <p className="text-xl font-bold text-success">{(stats.winRate * 100).toFixed(1)}%</p>
          </div>
          <div className="bg-card rounded-lg p-4 border border-border">
            <p className="text-muted-foreground text-xs">Total Profit</p>
            <p className={`text-xl font-bold ${stats.totalProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
              ${stats.totalProfit.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-4 mb-6">
        <h3 className="text-lg font-semibold mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3">
          <Link 
            to="/trading/BTC-USDT"
            className="bg-success/10 border border-success/20 rounded-lg p-4 flex items-center justify-between hover:bg-success/20 transition-colors"
          >
            <div>
              <p className="font-semibold text-success">Start Trading</p>
              <p className="text-xs text-muted-foreground">Trade crypto pairs</p>
            </div>
            <ArrowUpRight size={24} className="text-success" />
          </Link>
          <Link 
            to="/markets"
            className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center justify-between hover:bg-primary/20 transition-colors"
          >
            <div>
              <p className="font-semibold text-primary">Markets</p>
              <p className="text-xs text-muted-foreground">View all coins</p>
            </div>
            <Sparkles size={24} className="text-primary" />
          </Link>
        </div>
      </div>

      {/* Top Cryptocurrencies */}
      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Top Cryptocurrencies</h3>
          <Link to="/markets" className="text-primary text-sm font-medium">View All</Link>
        </div>
        <div className="space-y-2">
          {topCoins?.map((coin) => (
            <Link
              key={coin._id}
              to={`/trading/${coin.symbol.toUpperCase()}-USDT`}
              className="bg-card border border-border rounded-lg p-4 flex items-center justify-between hover:bg-secondary transition-colors"
            >
              <div className="flex items-center gap-3">
                <img src={coin.image} alt={coin.name} className="w-10 h-10 rounded-full" />
                <div>
                  <p className="font-semibold">{coin.symbol.toUpperCase()}</p>
                  <p className="text-xs text-muted-foreground">{coin.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">${coin.currentPrice.toFixed(2)}</p>
                <div className={`flex items-center gap-1 text-xs ${
                  coin.priceChangePercentage24h >= 0 ? 'text-success' : 'text-destructive'
                }`}>
                  {coin.priceChangePercentage24h >= 0 ? (
                    <TrendingUp size={12} />
                  ) : (
                    <TrendingDown size={12} />
                  )}
                  {Math.abs(coin.priceChangePercentage24h).toFixed(2)}%
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Active Trade Modal */}
      <ActiveTradeModal
        isOpen={!!activeTrade}
        tradeDetails={activeTrade}
        timeLeft={timeLeft}
        livePrice={topCoins?.find(c => c.symbol === 'btc')?.currentPrice || 0}
      />

      {/* Trade Result Modal */}
      <TradeResultModal
        isOpen={!!tradeResult}
        onClose={clearTradeResult}
        result={tradeResult}
      />
    </div>
  );
};

export default HomeScreen;
