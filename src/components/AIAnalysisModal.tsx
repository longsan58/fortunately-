import React, { useState, useEffect } from 'react';
import { X, Sparkles, TrendingUp, TrendingDown, AlertTriangle } from './Icons';

interface AIAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  pair: string;
}

const AIAnalysisModal: React.FC<AIAnalysisModalProps> = ({ isOpen, onClose, pair }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [analysis, setAnalysis] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      // Simulate AI analysis loading
      setTimeout(() => {
        setAnalysis({
          sentiment: Math.random() > 0.5 ? 'bullish' : 'bearish',
          confidence: Math.floor(Math.random() * 30) + 70, // 70-100%
          keyPoints: [
            'Technical indicators show strong momentum',
            'Volume analysis suggests increased interest',
            'Support levels are holding well',
            'Market sentiment remains positive'
          ],
          recommendation: Math.random() > 0.5 ? 'BUY' : 'SELL',
          targetPrice: Math.random() * 1000 + 40000,
          riskLevel: ['Low', 'Medium', 'High'][Math.floor(Math.random() * 3)]
        });
        setIsLoading(false);
      }, 2000);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="bg-gray-800 rounded-lg w-full max-w-md shadow-2xl animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white">AI Analysis</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-700 rounded-lg">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="text-center">
            <h3 className="text-xl font-bold text-white">{pair.replace('-', '/')}</h3>
            <p className="text-sm text-gray-400">AI-powered market analysis</p>
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 text-purple-400 mx-auto animate-spin mb-4" />
              <p className="text-gray-400">Analyzing market data...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Sentiment */}
              <div className="bg-gray-700 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Market Sentiment</span>
                  <div className="flex items-center gap-1">
                    {analysis.sentiment === 'bullish' ? (
                      <TrendingUp className="w-4 h-4 text-green-400" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-400" />
                    )}
                    <span className={`font-semibold capitalize ${analysis.sentiment === 'bullish' ? 'text-green-400' : 'text-red-400'}`}>
                      {analysis.sentiment}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Confidence</span>
                  <span className="font-bold text-white">{analysis.confidence}%</span>
                </div>
              </div>

              {/* Recommendation */}
              <div className="bg-gray-700 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Recommendation</span>
                  <span className={`font-bold px-3 py-1 rounded-full text-sm ${
                    analysis.recommendation === 'BUY' 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-red-500/20 text-red-400'
                  }`}>
                    {analysis.recommendation}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Target Price</span>
                  <span className="font-bold text-white">${analysis.targetPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
              </div>

              {/* Risk Level */}
              <div className="bg-gray-700 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Risk Level</span>
                  <div className="flex items-center gap-1">
                    <AlertTriangle className={`w-4 h-4 ${
                      analysis.riskLevel === 'Low' ? 'text-green-400' :
                      analysis.riskLevel === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                    }`} />
                    <span className={`font-semibold ${
                      analysis.riskLevel === 'Low' ? 'text-green-400' :
                      analysis.riskLevel === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {analysis.riskLevel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Key Points */}
              <div className="bg-gray-700 p-4 rounded-lg">
                <h4 className="text-sm font-semibold text-gray-400 mb-2">Key Insights</h4>
                <ul className="space-y-1">
                  {analysis.keyPoints.map((point: string, index: number) => (
                    <li key={index} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-purple-400 mt-1">•</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="text-xs text-gray-500 text-center">
                ⚠️ This is AI-generated analysis for educational purposes only. Not financial advice.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIAnalysisModal;
