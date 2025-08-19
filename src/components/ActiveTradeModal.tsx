import React from 'react';
import type { ActiveTradeState } from '../types.ts';
import { Clock, Loader } from './Icons.tsx';

interface ActiveTradeModalProps {
    isOpen: boolean;
    tradeDetails: ActiveTradeState | null;
    timeLeft: number;
    livePrice: number;
}

const ActiveTradeModal: React.FC<ActiveTradeModalProps> = ({ isOpen, tradeDetails, timeLeft, livePrice }) => {
    if (!isOpen || !tradeDetails) return null;

    const isBuy = tradeDetails.direction === 'Buy';
    const priceDiff = livePrice - tradeDetails.entryPrice;
    const isWinning = isBuy ? priceDiff > 0 : priceDiff < 0;
    const pnl = isWinning ? tradeDetails.expectedProfit : -tradeDetails.stake;

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-card rounded-lg w-full max-w-md shadow-2xl text-center p-6 space-y-4">
                <Loader className="w-12 h-12 text-primary mx-auto animate-spin" />
                <h2 className="text-2xl font-bold">Trade in Progress</h2>
                <p className="text-muted-foreground">Your {tradeDetails.pair} trade is active. Results will be available shortly.</p>

                <div className="grid grid-cols-2 gap-4 text-left p-4 bg-secondary rounded-lg">
                    <div>
                        <p className="text-sm text-muted-foreground">Direction</p>
                        <p className={`font-bold text-lg ${isBuy ? 'text-success' : 'text-destructive'}`}>{tradeDetails.direction}</p>
                    </div>
                     <div>
                        <p className="text-sm text-muted-foreground">Stake</p>
                        <p className="font-bold text-lg">${tradeDetails.stake.toLocaleString()}</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Entry Price</p>
                        <p className="font-bold text-lg">${tradeDetails.entryPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                     <div>
                        <p className="text-sm text-muted-foreground">Current Price</p>
                        <p className="font-bold text-lg">${livePrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-center gap-2">
                        <Clock className="w-6 h-6 text-primary" />
                        <p className="text-4xl font-bold font-mono text-primary">{timeLeft}s</p>
                    </div>
                    <p className="text-sm text-muted-foreground">Time Remaining</p>
                </div>

                 <div className="p-4 rounded-lg bg-secondary">
                    <p className="text-sm text-muted-foreground">Potential P&L</p>
                    <p className={`text-2xl font-bold ${pnl >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {pnl >= 0 ? '+' : '-'}${Math.abs(pnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ActiveTradeModal;