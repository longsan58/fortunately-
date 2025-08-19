


import React, { useState } from 'react';
import type { User } from '../types.ts';
import { X } from './Icons.tsx';

interface TradeOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    tradeDirection: 'Buy' | 'Sell';
    pair: string;
    price: number;
    balance: number;
    onPlaceOrder: (details: {
        amount: number;
        type: 'buy' | 'sell';
        option: { duration: number; profitRate: number, commissionRate: number };
    }) => void;
}

const tradeOptions = [
    { duration: 100, profitRate: 0.08, commissionRate: 0.05 },
    { duration: 200, profitRate: 0.10, commissionRate: 0.05 },
    { duration: 300, profitRate: 0.20, commissionRate: 0.05 },
    { duration: 600, profitRate: 0.30, commissionRate: 0.05 },
];

const TradeOrderModal: React.FC<TradeOrderModalProps> = ({
    isOpen,
    onClose,
    tradeDirection,
    pair,
    price,
    balance,
    onPlaceOrder,
}) => {
    const [amount, setAmount] = useState<number | string>(10);
    const [selectedOption, setSelectedOption] = useState(tradeOptions[1]);
    const isBuy = tradeDirection === 'Buy';

    if (!isOpen) return null;

    const handlePlaceOrder = () => {
        const numericAmount = Number(amount);
        if (numericAmount <= 0) {
            alert("Please enter a valid amount.");
            return;
        }
        if (numericAmount > balance) {
            alert("Insufficient balance.");
            return;
        }
        onPlaceOrder({
            amount: numericAmount,
            type: isBuy ? 'buy' : 'sell',
            option: selectedOption,
        });
    };

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAmount(e.target.value);
    }
    
    const profit = Number(amount) * selectedOption.profitRate;
    const commission = Number(amount) * selectedOption.commissionRate;
    const totalCost = Number(amount) + commission;


    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-card rounded-lg w-full max-w-md shadow-2xl animate-fade-in" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <h2 className={`text-lg font-semibold ${isBuy ? 'text-success' : 'text-destructive'}`}>
                        {isBuy ? 'BUY' : 'SELL'}
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-secondary rounded-lg"><X className="w-4 h-4" /></button>
                </div>

                <div className="p-4 space-y-4">
                    <div className="flex justify-between text-sm">
                        <span>{pair}</span>
                        <span>Current Price: ${price.toLocaleString()}</span>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2">Settlement Time</label>
                        <div className="grid grid-cols-4 gap-2">
                            {tradeOptions.map(opt => (
                                <button
                                    key={opt.duration}
                                    onClick={() => setSelectedOption(opt)}
                                    className={`p-2 rounded-lg text-center transition-colors border ${selectedOption.duration === opt.duration ? 'bg-primary text-primary-foreground border-primary' : 'bg-secondary hover:bg-primary/20 border-border'}`}
                                >
                                    <p className="font-bold">{opt.duration}s</p>
                                    <p className="text-xs">+{opt.profitRate * 100}%</p>
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium mb-2">Stake Amount</label>
                         <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                            <input 
                                type="number"
                                value={amount}
                                onChange={handleAmountChange}
                                className="w-full p-3 pl-7 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>
                         <p className="text-xs text-muted-foreground mt-1">Available: {balance.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})} USDT</p>
                    </div>

                    <div className="space-y-1 text-sm bg-secondary p-3 rounded-lg">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Commission ({selectedOption.commissionRate * 100}%)</span>
                            <span>${commission.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Total Cost</span>
                            <span className="font-semibold">${totalCost.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-success">
                            <span className="text-muted-foreground">Potential Profit</span>
                            <span className="font-bold">+${profit.toFixed(2)}</span>
                        </div>
                    </div>

                    <button
                        onClick={handlePlaceOrder}
                        className={`w-full py-2.5 rounded-lg font-bold text-base text-white transition-colors ${isBuy ? 'bg-success hover:bg-success/90' : 'bg-destructive hover:bg-destructive/90'}`}
                    >
                        Confirm {tradeDirection}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TradeOrderModal;