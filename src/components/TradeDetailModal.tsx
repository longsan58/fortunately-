import React from 'react';
import { X, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Doc } from '../../convex/_generated/dataModel';

type TimedTradeDoc = Doc<"timedTrades">;

interface TradeDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  trade: TimedTradeDoc | null;
}

const TradeDetailModal: React.FC<TradeDetailModalProps> = ({ isOpen, onClose, trade }) => {
  if (!isOpen || !trade) return null;

  const isProfit = trade.isWin ?? false;
  const profitLossColor = isProfit ? 'text-green-500' : 'text-red-500';

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md text-white border border-slate-700">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Trade Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Pair</span>
            <span className="font-semibold text-lg">{trade.pair}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Direction</span>
            <span className={`font-semibold flex items-center gap-1 ${trade.direction === 'Buy' ? 'text-green-400' : 'text-red-400'}`}>
              {trade.direction === 'Buy' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              {trade.direction}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Stake</span>
            <span className="font-semibold">${trade.stake.toFixed(2)}</span>
          </div>
          <hr className="border-slate-700" />
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Entry Price</span>
            <span className="font-mono">${trade.entryPrice.toFixed(4)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Exit Price</span>
            <span className="font-mono">${trade.exitPrice?.toFixed(4) ?? 'N/A'}</span>
          </div>
          <hr className="border-slate-700" />
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Opened</span>
            <span className="text-sm">{formatDate(trade.openTimestamp)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Closed</span>
            <span className="text-sm">{formatDate(trade.closeTimestamp)}</span>
          </div>
          <hr className="border-slate-700" />
          <div className="flex justify-between items-center text-lg">
            <span className="text-gray-400">Result</span>
            <span className={`font-bold ${profitLossColor}`}>
              {isProfit ? '+' : '-'}${Math.abs(trade.profit ?? trade.stake).toFixed(2)}
            </span>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="w-full mt-6 py-2.5 rounded-lg font-semibold text-white transition-colors bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-800"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default TradeDetailModal;
