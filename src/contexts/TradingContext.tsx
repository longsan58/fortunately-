import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import { useAuth } from './AuthContext';
import type { Order, ChartDataPoint, PlaceOrderDetails, ActiveTradeState, TradeResultState, MarketTrade, Trade } from '../types';

interface TradingContextType {
    activePair: string;
    chartData: ChartDataPoint[];
    bids: Order[];
    asks: Order[];
    trades: MarketTrade[];
    headerStats: any;
    activeTrade: ActiveTradeState | null;
    tradeResult: TradeResultState | null;
    timeLeft: number;
    placeOrder: (details: PlaceOrderDetails) => void;
    clearTradeResult: () => void;
    setActivePair: (pair: string) => void;
    isProcessing: boolean;
}

const generateInitialChartData = (length = 50) => {
    const data: ChartDataPoint[] = [];
    let lastPrice = 68000 + (Math.random() - 0.5) * 2000;
    for (let i = 0; i < length; i++) {
        const open = lastPrice;
        const priceChange = (Math.random() - 0.48) * 500;
        lastPrice += priceChange;
        const volume = Math.random() * 100 + 10;
        data.push({ name: `T-${length - i}`, price: lastPrice, volume, open, close: lastPrice });
    }
    return data;
};

const generateOrderBook = (count: number, startPrice: number, isBids: boolean) => {
    return Array.from({ length: count }, (_, i) => {
        const price = startPrice + (isBids ? -i : i) * Math.random() * 10;
        const amount = Math.random() * 2;
        return { price, amount, total: price * amount };
    }).sort((a, b) => isBids ? b.price - a.price : a.price - b.price);
};

const generateInitialTrades = (length = 30): MarketTrade[] => {
    return Array.from({ length }, (_, i) => ({
        id: `trade-${i}`,
        time: new Date(Date.now() - i * 15000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        price: 69480 + Math.random() * 40 - 20,
        amount: Math.random() * 0.5,
        direction: Math.random() > 0.5 ? 'Buy' : 'Sell',
    }));
};

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export const TradingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();

    const activeTradeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const [activePair, setActivePair] = useState('BTC-USDT');
    const [chartData, setChartData] = useState<ChartDataPoint[]>(generateInitialChartData());
    const [bids, setBids] = useState<Order[]>(() => generateOrderBook(20, 69450, true));
    const [asks, setAsks] = useState<Order[]>(() => generateOrderBook(20, 69500, false));
    const [trades, setTrades] = useState<MarketTrade[]>(generateInitialTrades());
    const [headerStats, setHeaderStats] = useState({
        lastPrice: chartData.length > 0 ? chartData[chartData.length - 1].price : 69500,
        changeValue: 1230.45,
        changePercent: 1.82,
        isPositive: true,
        high: 70123.88,
        low: 68890.10,
    });

    const headerStatsRef = useRef(headerStats);
    headerStatsRef.current = headerStats;

    const [activeTrade, setActiveTrade] = useState<ActiveTradeState | null>(null);
    const [tradeResult, setTradeResult] = useState<TradeResultState | null>(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        const simulationInterval = setInterval(() => {
            setChartData(prevData => {
                if (prevData.length === 0) return [];
                const lastPoint = prevData[prevData.length - 1];
                const newPrice = lastPoint.price + (Math.random() - 0.48) * 150;
                const newData = [...prevData.slice(1), {
                    name: new Date().toLocaleTimeString([], { minute: '2-digit', second: '2-digit' }),
                    price: newPrice,
                    volume: Math.random() * 100 + 10,
                    open: lastPoint.price,
                    close: newPrice,
                }];

                setHeaderStats(prev => ({
                    ...prev,
                    lastPrice: newPrice,
                    changeValue: newPrice - (prev.high - 500),
                    changePercent: ((newPrice - (prev.high - 500)) / (prev.high-500)) * 100,
                    isPositive: newPrice >= lastPoint.price,
                    high: Math.max(prev.high, newPrice),
                    low: Math.min(prev.low, newPrice),
                }));
                return newData;
            });

            setTrades(prev => {
                const newTrade: MarketTrade = {
                    id: `trade-${Date.now()}`,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                    price: headerStatsRef.current.lastPrice + (Math.random() - 0.5) * 10,
                    amount: Math.random() * 0.5,
                    direction: Math.random() > 0.5 ? 'Buy' : 'Sell',
                };
                return [newTrade, ...prev.slice(0, 29)];
            });

            const updateOrders = (orders: Order[]) => orders.map(o => ({ ...o, price: o.price + (Math.random() - 0.5) * 0.5, amount: Math.max(0.001, o.amount + (Math.random() - 0.5) * 0.1) }));
            setBids(prev => updateOrders(prev).sort((a, b) => b.price - a.price));
            setAsks(prev => updateOrders(prev).sort((a, b) => a.price - b.price));

        }, 2000);

        return () => {
            clearInterval(simulationInterval);
            if (activeTradeTimeoutRef.current) clearTimeout(activeTradeTimeoutRef.current);
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const placeOrder = (details: PlaceOrderDetails) => {
        if (!user || isProcessing || activeTrade) return;

        setIsProcessing(true);
        const commission = details.stake * (details.commissionPercentage / 100);
        const totalCost = details.stake + commission;

        const usdtBalance = user.portfolio?.assets?.USDT?.amount || 0;

        if (usdtBalance < totalCost) {
            alert("Insufficient USDT balance.");
            setIsProcessing(false);
            return;
        }

        const newActiveTrade: ActiveTradeState = {
            ...details,
            entryPrice: headerStats.lastPrice,
            expectedProfit: details.stake * (details.profitPercentage / 100),
        };
        setActiveTrade(newActiveTrade);
        setTimeLeft(details.settlementDuration);
        setIsProcessing(false);

        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        if (activeTradeTimeoutRef.current) clearTimeout(activeTradeTimeoutRef.current);
        activeTradeTimeoutRef.current = setTimeout(() => {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            
            const exitPrice = headerStatsRef.current.lastPrice;
            const priceDifference = exitPrice - newActiveTrade.entryPrice;
            
            let isWin: boolean;
            let pnl: number;
            let finalProfitPercentage = newActiveTrade.profitPercentage;

            if (newActiveTrade.direction === 'Sell') {
                // Force win for SELL trades with random profit between 8% and 25%
                isWin = true;
                const randomProfitRatio = Math.random() * (0.25 - 0.08) + 0.08; // 0.08 to 0.25
                pnl = newActiveTrade.stake * randomProfitRatio;
                finalProfitPercentage = randomProfitRatio * 100;
            } else { // Original logic for BUY trades
                isWin = priceDifference > 0;
                pnl = isWin ? newActiveTrade.expectedProfit : -newActiveTrade.stake;
            }
            
            setTradeResult({ 
                outcome: isWin ? 'Win' : 'Loss', 
                pnl,
                stake: newActiveTrade.stake,
                profitPercentage: finalProfitPercentage,
            });
            setActiveTrade(null);

        }, details.settlementDuration * 1000);
    };

    const clearTradeResult = () => {
        setTradeResult(null);
    };

    const value: TradingContextType = {
        activePair,
        chartData,
        bids,
        asks,
        trades,
        headerStats,
        activeTrade,
        tradeResult,
        timeLeft,
        placeOrder,
        clearTradeResult,
        setActivePair,
        isProcessing
    };

    return <TradingContext.Provider value={value}>{children}</TradingContext.Provider>;
};

export const useTrading = () => {
    const context = useContext(TradingContext);
    if (context === undefined) {
        throw new Error('useTrading must be used within a TradingProvider');
    }
    return context;
};
