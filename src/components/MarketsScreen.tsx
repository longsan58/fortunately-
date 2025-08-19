import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  TrendingUp,
  TrendingDown,
  Star,
  RefreshCw,
  AlertCircle,
} from "../components/Icons";
import type { CryptoCoin } from "../types";

type CurrencyTab = "USDT" | "BTC" | "ETH" | "Favorites";

interface CurrencyTabProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

const CurrencyTab: React.FC<CurrencyTabProps> = ({
  label,
  isActive,
  onClick,
}) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
      isActive
        ? "bg-primary text-primary-foreground"
        : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-primary/10"
    }`}
  >
    {label}
  </button>
);

interface TableHeaderProps {}

const TableHeader: React.FC<TableHeaderProps> = () => (
  <div className="grid grid-cols-12 gap-4 p-4 text-sm font-medium text-muted-foreground border-b border-border">
    <div className="col-span-1"></div>
    <div className="col-span-5">Name</div>
    <div className="col-span-3 text-right">Price</div>
    <div className="col-span-3 text-right">24h Change</div>
  </div>
);

interface CoinRowProps {
  coin: CryptoCoin;
  onClick: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

const CoinRow: React.FC<CoinRowProps> = ({
  coin,
  onClick,
  isFavorite,
  onToggleFavorite,
}) => {
  const isPositive = (coin.price_change_percentage_24h ?? 0) >= 0;

  return (
    <div
      className="grid grid-cols-12 gap-4 p-4 hover:bg-secondary cursor-pointer transition-colors border-b border-border last:border-b-0"
      onClick={onClick}
    >
      <div className="col-span-1 flex items-center">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className="p-1 hover:bg-secondary rounded transition-colors"
        >
          <Star
            className={`w-4 h-4 ${
              isFavorite
                ? "text-yellow-500 fill-current"
                : "text-muted-foreground"
            }`}
          />
        </button>
      </div>

      <div className="col-span-5 flex items-center gap-3">
        {coin.image ? (
          <img
            src={coin.image}
            alt={coin.name}
            className="w-8 h-8 rounded-full"
            onError={(e) => {
              const currentTarget = e.currentTarget as HTMLImageElement;
              currentTarget.style.display = "none";
              const nextSibling = currentTarget.nextElementSibling as HTMLElement;
              if (nextSibling) {
                nextSibling.classList.remove("hidden");
              }
            }}
          />
        ) : null}
        <div
          className={`w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-medium ${coin.image ? "hidden" : ""}`}
        >
          {coin.symbol.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="font-medium text-foreground truncate">
            {coin.name}
          </div>
          <div className="text-sm text-muted-foreground">
            {coin.symbol.toUpperCase()}
          </div>
        </div>
        {coin.market_cap_rank && (
          <div className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">
            #{coin.market_cap_rank}
          </div>
        )}
      </div>

      <div className="col-span-3 text-right">
        <div className="font-medium text-foreground">
          $
          {coin.current_price.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 6,
          })}
        </div>
        {coin.market_cap && (
          <div className="text-sm text-muted-foreground">
            ${(coin.market_cap / 1000000).toFixed(0)}M
          </div>
        )}
      </div>

      <div className="col-span-3 text-right">
        <div
          className={`font-medium flex items-center justify-end gap-1 ${
            isPositive ? "text-success" : "text-destructive"
          }`}
        >
          {isPositive ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          {isPositive ? "+" : ""}
          {(coin.price_change_percentage_24h ?? 0).toFixed(2)}%
        </div>
      </div>
    </div>
  );
};

// Stable mock data with realistic variations
const generateMockData = (): CryptoCoin[] => [
  {
    id: "bitcoin",
    symbol: "btc",
    name: "Bitcoin",
    image: "https://assets.coingecko.com/coins/images/1/large/bitcoin.png",
    current_price: 69500.12 + Math.random() * 2000 - 1000,
    price_change_percentage_24h: 2.43 + Math.random() * 6 - 3,
    market_cap: 1380000000000,
    market_cap_rank: 1,
    total_volume: 35000000000,
  },
  {
    id: "ethereum",
    symbol: "eth",
    name: "Ethereum",
    image: "https://assets.coingecko.com/coins/images/279/large/ethereum.png",
    current_price: 3850.75 + Math.random() * 400 - 200,
    price_change_percentage_24h: -1.24 + Math.random() * 6 - 3,
    market_cap: 463000000000,
    market_cap_rank: 2,
    total_volume: 18000000000,
  },
  {
    id: "tether",
    symbol: "usdt",
    name: "Tether",
    image: "https://assets.coingecko.com/coins/images/325/large/Tether.png",
    current_price: 1.0 + Math.random() * 0.01 - 0.005,
    price_change_percentage_24h: 0.01 + Math.random() * 0.2 - 0.1,
    market_cap: 95000000000,
    market_cap_rank: 3,
    total_volume: 60000000000,
  },
  {
    id: "ripple",
    symbol: "xrp",
    name: "XRP",
    image: "https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png",
    current_price: 0.52 + Math.random() * 0.2 - 0.1,
    price_change_percentage_24h: 3.12 + Math.random() * 6 - 3,
    market_cap: 28500000000,
    market_cap_rank: 4,
    total_volume: 1500000000,
  },
  {
    id: "solana",
    symbol: "sol",
    name: "Solana",
    image: "https://assets.coingecko.com/coins/images/4128/large/solana.png",
    current_price: 160.25 + Math.random() * 40 - 20,
    price_change_percentage_24h: 4.87 + Math.random() * 6 - 3,
    market_cap: 75600000000,
    market_cap_rank: 5,
    total_volume: 2500000000,
  },
  {
    id: "dogecoin",
    symbol: "doge",
    name: "Dogecoin",
    image: "https://assets.coingecko.com/coins/images/5/large/dogecoin.png",
    current_price: 0.1523 + Math.random() * 0.04 - 0.02,
    price_change_percentage_24h: -2.45 + Math.random() * 6 - 3,
    market_cap: 22400000000,
    market_cap_rank: 6,
    total_volume: 1200000000,
  },
  {
    id: "cardano",
    symbol: "ada",
    name: "Cardano",
    image: "https://assets.coingecko.com/coins/images/975/large/cardano.png",
    current_price: 0.45 + Math.random() * 0.2 - 0.1,
    price_change_percentage_24h: 0.75 + Math.random() * 6 - 3,
    market_cap: 15200000000,
    market_cap_rank: 7,
    total_volume: 800000000,
  },
  {
    id: "litecoin",
    symbol: "ltc",
    name: "Litecoin",
    image: "https://assets.coingecko.com/coins/images/2/large/litecoin.png",
    current_price: 105.25 + Math.random() * 20 - 10,
    price_change_percentage_24h: 1.87 + Math.random() * 6 - 3,
    market_cap: 7800000000,
    market_cap_rank: 8,
    total_volume: 600000000,
  },
];

export default function MarketsScreen() {
  const navigate = useNavigate();
  const [coins, setCoins] = useState<CryptoCoin[]>([]);
  const [filteredCoins, setFilteredCoins] = useState<CryptoCoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CurrencyTab>("USDT");
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isOnline, setIsOnline] = useState(false);

  const fetchingRef = useRef(false);

  // Load favorites from localStorage
  useEffect(() => {
    const savedFavorites = localStorage.getItem("cryptotrade_favorites");
    if (savedFavorites) {
      setFavorites(new Set(JSON.parse(savedFavorites)));
    }
  }, []);

  const fetchMarketData = useCallback(async () => {
    // Prevent multiple concurrent calls
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    setLoading(true);
    setError(null);

    try {
      // Try API with very short timeout
      const fetchPromise = fetch(
        "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h",
        {
          headers: { Accept: "application/json" },
        },
      ).then((response) => {
        if (!response.ok) throw new Error("API Error");
        return response.json();
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Timeout")), 3000),
      );

      const data = await Promise.race([fetchPromise, timeoutPromise]);

      if (Array.isArray(data) && data.length > 0) {
        setCoins(data);
        setIsOnline(true);
      } else {
        throw new Error("Invalid data");
      }
    } catch (err) {
      // Always fall back to mock data
      console.log("Using demo data:", err);
      setCoins(generateMockData());
      setIsOnline(false);
      setError("Using demo data - API unavailable");
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchMarketData();

    // Simple interval
    const interval = setInterval(() => {
      if (!fetchingRef.current) {
        fetchMarketData();
      }
    }, 30000);

    return () => {
      clearInterval(interval);
      fetchingRef.current = false;
    };
  }, [fetchMarketData]);

  // Filter coins based on active tab and search query
  useEffect(() => {
    let filtered = coins;

    // Filter by tab
    if (activeTab === "Favorites") {
      filtered = coins.filter((coin) => favorites.has(coin.id));
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (coin) =>
          coin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          coin.symbol.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    setFilteredCoins(filtered);
  }, [coins, activeTab, searchQuery, favorites]);

  const handleCoinClick = (coin: CryptoCoin) => {
    const baseCurrency = activeTab === "Favorites" ? "USDT" : activeTab;
    navigate(`/trading/${coin.symbol.toUpperCase()}-${baseCurrency}`);
  };

  const toggleFavorite = (coinId: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(coinId)) {
      newFavorites.delete(coinId);
    } else {
      newFavorites.add(coinId);
    }
    setFavorites(newFavorites);
    localStorage.setItem(
      "cryptotrade_favorites",
      JSON.stringify(Array.from(newFavorites)),
    );
  };

  const tabs: { key: CurrencyTab; label: string }[] = [
    { key: "USDT", label: "USDT" },
    { key: "BTC", label: "BTC" },
    { key: "ETH", label: "ETH" },
    { key: "Favorites", label: "Favorites" },
  ];

  if (loading && coins.length === 0) {
    return (
      <div className="min-h-screen bg-background text-foreground pb-24">
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading market data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b border-border z-10">
        <div className="p-4">
          <h1 className="text-xl font-semibold mb-4">Markets</h1>

          {/* Show demo indicator if using mock data */}
          {!isOnline && (
            <div className="mb-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
              <div className="flex items-center gap-2 text-primary text-sm">
                <AlertCircle className="w-4 h-4" />
                Demo mode - {error}
              </div>
            </div>
          )}

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search cryptocurrencies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          {/* Currency Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <CurrencyTab
                key={tab.key}
                label={tab.label}
                isActive={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Market Data */}
      <div className="bg-card mx-4 rounded-lg overflow-hidden border border-border">
        <TableHeader />

        {loading && coins.length > 0 && (
          <div className="p-4 text-center">
            <RefreshCw className="w-4 h-4 animate-spin text-primary mx-auto" />
          </div>
        )}

        {filteredCoins.length === 0 && !loading ? (
          <div className="p-8 text-center">
            <p className="text-muted-foreground">
              {searchQuery
                ? "No cryptocurrencies found matching your search."
                : activeTab === "Favorites"
                  ? "No favorites added yet. Star coins to add them to favorites."
                  : "No data available."}
            </p>
          </div>
        ) : (
          <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
            {filteredCoins.map((coin) => (
              <CoinRow
                key={coin.id}
                coin={coin}
                onClick={() => handleCoinClick(coin)}
                isFavorite={favorites.has(coin.id)}
                onToggleFavorite={() => toggleFavorite(coin.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Refresh button for demo data */}
      {!isOnline && (
        <div className="mx-4 mt-4 text-center">
          <button
            onClick={fetchMarketData}
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg font-medium transition-colors inline-flex items-center gap-2"
            disabled={loading}
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Try live data
          </button>
        </div>
      )}
    </div>
  );
}
