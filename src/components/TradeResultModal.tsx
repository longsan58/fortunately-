import React from 'react';
import type { TradeResultState } from '../types.ts';
import { CheckCircle, X, AlertCircle } from './Icons.tsx';

interface TradeResultModalProps {
    isOpen: boolean;
    onClose: () => void;
    result: TradeResultState | null;
}

const TradeResultModal: React.FC<TradeResultModalProps> = ({ isOpen, onClose, result }) => {
    if (!isOpen || !result) return null;

    const isWin = result.outcome === 'Win';

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-card rounded-lg w-full max-w-sm shadow-2xl text-center p-6 space-y-4" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-2 right-2 p-2 hover:bg-secondary rounded-full">
                    <X className="w-5 h-5" />
                </button>
                
                {isWin ? (
                    <CheckCircle className="w-16 h-16 text-success mx-auto" />
                ) : (
                    <AlertCircle className="w-16 h-16 text-destructive mx-auto" />
                )}
                
                <h2 className={`text-3xl font-bold ${isWin ? 'text-success' : 'text-destructive'}`}>
                    Trade {result.outcome}
                </h2>

                <div className="p-4 bg-secondary rounded-lg">
                    <p className="text-sm text-muted-foreground">Net P&L</p>
                    <p className={`text-4xl font-bold ${isWin ? 'text-success' : 'text-destructive'}`}>
                        {result.pnl >= 0 ? '+' : '-'}${Math.abs(result.pnl).toFixed(2)}
                    </p>
                </div>

                <div className="text-left space-y-2 text-sm">
                     <div className="flex justify-between">
                        <span className="text-muted-foreground">Result</span>
                        <span className={`font-semibold ${isWin ? 'text-success' : 'text-destructive'}`}>{result.outcome}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Stake</span>
                        <span>${result.stake.toFixed(2)}</span>
                    </div>
                     <div className="flex justify-between">
                        <span className="text-muted-foreground">Profit Rate</span>
                        <span>{result.profitPercentage}%</span>
                    </div>
                </div>

                <button 
                    onClick={onClose}
                    className="w-full bg-primary text-primary-foreground font-bold py-3 rounded-lg text-base hover:bg-primary/90 transition-colors"
                >
                    Continue Trading
                </button>
            </div>
        </div>
    );
};

export default TradeResultModal;