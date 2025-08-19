


import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AreaChart, Area, Tooltip, ResponsiveContainer, YAxis, XAxis } from 'recharts';
import { useTrading } from '../contexts/TradingContext.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import type { Order } from '../types.ts';
import ActiveTradeModal from '../components/ActiveTradeModal.tsx';
import TradeResultModal from '../components/TradeResultModal.tsx';
import TradeOrderModal from '../components/TradeOrderModal.tsx';
import AIAnalysisModal from '../components/AIAnalysisModal.tsx';
import { ArrowLeft, Sparkles } from '../components/Icons.tsx';

// --- Local Components ---

const Header = ({ stats, pair, onBack, onOpenAiAnalysis }: { stats: any, pair: string, onBack: () => void, onOpenAiAnalysis: () => void }) => (
    <div className="p-4 border-b border-border sticky top-0 bg-background/80 backdrop-blur-sm z-10">
        <div className="flex items-center justify-between">
             <div className="flex items-center gap-2">
                <button onClick={onBack} className="p-2 hover:bg-secondary rounded-lg -ml-2">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-xl font-bold">{pair.replace('-', '/')}</h1>
                <button onClick={onOpenAiAnalysis} className="p-2 hover:bg-secondary rounded-full text-primary" aria-label="Get AI Analysis">
                    <Sparkles className="w-5 h-5" />
                </button>
            </div>
            <div className={`text-lg font-bold ${stats.isPositive ? 'text-success' : 'text-destructive'}`}>
                {stats.lastPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
        </div>
        <div className="grid grid-cols-3 gap-x-4 mt-2 text-xs text-muted-foreground">
            <div>
                <span className="mr-1">24h Chg</span>
                <span className={`${stats.isPositive ? 'text-success' : 'text-destructive'}`}>{stats.changePercent.toFixed(2)}%</span>
            </div>
            <p>24h High: {stats.high.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <p>24h Low: {stats.low.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
    </div>
);

const OrderBook = ({ bids, asks, trades, lastPrice, isPositive }: { bids: Order[], asks: Order[], trades: any[], lastPrice: number, isPositive: boolean }) => {
    const [activeTab, setActiveTab] = useState('orderBook');
    
    const renderOrderRows = (orders: Order[], isBids: boolean) => {
        const maxTotal = Math.max(...orders.map(o => o.total));
        return orders.slice(0, 10).map((order, i) => (
             <div key={i} className="grid grid-cols-3 gap-2 py-1.5 px-4 relative text-xs">
                <div 
                    className={`absolute top-0 h-full ${isBids ? 'bg-success/10 right-0' : 'bg-destructive/10 left-0'}`} 
                    style={{ width: `${(order.total / maxTotal) * 100}%` }}
                ></div>
                <p className={isBids ? 'text-success' : 'text-destructive'}>{order.price.toFixed(2)}</p>
                <p className="text-right">{order.amount.toFixed(4)}</p>
                <p className="text-right">{(order.price * order.amount).toLocaleString('en-US', {minimumFractionDigits: 2})}</p>
            </div>
        ));
    };
    
     const renderTradeRows = (trades: any[]) => {
        return trades.slice(0, 20).map((trade) => (
             <div key={trade.id} className="grid grid-cols-3 gap-2 py-1.5 px-4 relative text-xs">
                <p className={trade.direction === 'Buy' ? 'text-success' : 'text-destructive'}>{trade.price.toFixed(2)}</p>
                <p className="text-right">{trade.amount.toFixed(4)}</p>
                <p className="text-right text-muted-foreground">{trade.time}</p>
            </div>
        ));
    };

    return (
        <div className="text-xs border-t border-border">
             <div className="grid grid-cols-2 text-center text-sm font-medium border-b border-border">
                <button onClick={() => setActiveTab('orderBook')} className={`py-2 ${activeTab === 'orderBook' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}>Order Book</button>
                <button onClick={() => setActiveTab('trades')} className={`py-2 ${activeTab === 'trades' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}>Market Trades</button>
            </div>
            
            <div className="grid grid-cols-3 gap-2 px-4 py-2 text-muted-foreground">
                <p>Price (USDT)</p>
                <p className="text-right">Amount (BTC)</p>
                <p className="text-right">{activeTab === 'orderBook' ? 'Total (USDT)' : 'Time'}</p>
            </div>

            {activeTab === 'orderBook' ? (
                <>
                    <div>{renderOrderRows(asks.slice().reverse(), false)}</div>
                    <div className={`py-2 my-1 text-center text-lg font-bold border-y border-border ${isPositive ? 'text-success' : 'text-destructive'}`}>
                        {lastPrice.toFixed(2) || '...'}
                    </div>
                    <div>{renderOrderRows(bids, true)}</div>
                </>
            ) : (
                 <div>{renderTradeRows(trades)}</div>
            )}
        </div>
    )
};


const TradePanel = ({ onOpenOrderModal }: { onOpenOrderModal: (direction: 'Buy' | 'Sell') => void }) => {
    return (
        <div className="fixed bottom-16 md:bottom-0 left-0 right-0 p-2 bg-background/80 backdrop-blur-sm border-t border-border z-20">
            <div className="grid grid-cols-2 gap-2">
                <button
                    onClick={() => onOpenOrderModal('Buy')}
                    className="w-full bg-success hover:bg-success/90 text-success-foreground font-bold py-2.5 rounded-lg text-base transition-colors"
                >
                    BUY
                </button>
                <button
                    onClick={() => onOpenOrderModal('Sell')}
                    className="w-full bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold py-2.5 rounded-lg text-base transition-colors"
                >
                    SELL
                </button>
            </div>
        </div>
    );
};


const TradingScreen = () => {
    const { pair = 'BTC-USDT' } = useParams();
    const navigate = useNavigate();
    const { chartData, bids, asks, trades, placeOrder, headerStats, activeTrade, tradeResult, timeLeft, clearTradeResult, setActivePair } = useTrading();
    const { user } = useAuth();
    
    useEffect(() => {
        setActivePair(pair);
    }, [pair, setActivePair]);

    const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
    const [tradeDirection, setTradeDirection] = useState<'Buy' | 'Sell'>('Buy');
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);

    const handleOpenOrderModal = (direction: 'Buy' | 'Sell') => {
        setTradeDirection(direction);
        setIsOrderModalOpen(true);
    };

    const handlePlaceOrder = (details: any) => {
        placeOrder({
            pair: pair,
            direction: details.type === 'buy' ? 'Buy' : 'Sell',
            stake: details.amount,
            settlementDuration: details.option.duration,
            profitPercentage: details.option.profitRate * 100,
            commissionPercentage: details.option.commissionRate * 100,
        });
        setIsOrderModalOpen(false);
    };

    return (
        <div className="bg-background min-h-screen pb-40">
            <Header 
                stats={headerStats} 
                pair={pair} 
                onBack={() => navigate(-1)}
                onOpenAiAnalysis={() => setIsAiModalOpen(true)}
            />
            
            <div className="h-64 md:h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
                        <defs>
                            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={headerStats.isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} stopOpacity={0.8}/>
                                <stop offset="95%" stopColor={headerStats.isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} labelStyle={{ color: 'hsl(var(--foreground))' }} itemStyle={{ color: 'hsl(var(--foreground))' }} />
                        <YAxis domain={['dataMin - 100', 'dataMax + 100']} hide={true} />
                        <XAxis dataKey="name" hide={true} />
                        <Area type="monotone" dataKey="price" stroke={headerStats.isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            
            <OrderBook bids={bids} asks={asks} trades={trades} lastPrice={headerStats.lastPrice} isPositive={headerStats.isPositive} />

            <TradePanel onOpenOrderModal={handleOpenOrderModal} />
            
            <TradeOrderModal
                isOpen={isOrderModalOpen}
                onClose={() => setIsOrderModalOpen(false)}
                tradeDirection={tradeDirection}
                pair={pair}
                price={headerStats.lastPrice}
                balance={user?.portfolio?.assets?.USDT?.amount || 0}
                onPlaceOrder={handlePlaceOrder}
            />

            <ActiveTradeModal
                isOpen={!!activeTrade}
                tradeDetails={activeTrade}
                timeLeft={timeLeft}
                livePrice={headerStats.lastPrice}
            />

            <TradeResultModal
                isOpen={!!tradeResult}
                onClose={clearTradeResult}
                result={tradeResult}
            />

            <AIAnalysisModal
                isOpen={isAiModalOpen}
                onClose={() => setIsAiModalOpen(false)}
                pair={pair}
            />

        </div>
    );
};

export default TradingScreen;