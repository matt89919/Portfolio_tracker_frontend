// src/components/TransactionPanel.tsx
import { useState, useEffect, type FormEvent } from 'react';

interface TransactionPanelProps {
  onBuyHolding: (payload: any) => Promise<void>;
  onAddDeposit: (amount: number) => Promise<void>;
  freeCash: number;
}

const TransactionPanel = ({ onBuyHolding, onAddDeposit, freeCash }: TransactionPanelProps) => {
  const [actionType, setActionType] = useState<'stock' | 'option' | 'deposit'>('stock');

  // State for buying holdings
  const [symbol, setSymbol] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [optionType, setOptionType] = useState<'call' | 'put'>('call');
  const [strikePrice, setStrikePrice] = useState('');
  const [expirationDate, setExpirationDate] = useState('');

  // State for depositing
  const [depositAmount, setDepositAmount] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Real-time calculation for buys
  const isOption = actionType === 'option';
  const multiplier = isOption ? 100 : 1;
  const totalCost = (parseFloat(price) || 0) * (parseFloat(quantity) || 0) * multiplier;
  const cashAfterPurchase = freeCash - totalCost;
  const canAfford = cashAfterPurchase >= 0;

  // Clear form fields when the action type changes
  useEffect(() => {
    setSymbol('');
    setPrice('');
    setQuantity('');
    setStrikePrice('');
    setExpirationDate('');
    setDepositAmount('');
    setError(null);
    setSuccess(null);
  }, [actionType]);

  const handleBuySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!canAfford) {
      setError('Insufficient free cash for this transaction.');
      return;
    }

    let payload: any = {
      transaction_type: 'buy',
      symbol: symbol.toUpperCase(),
      quantity: parseFloat(quantity),
      price: parseFloat(price),
    };

    if (isOption) {
      payload = {
        ...payload,
        strike_price: parseFloat(strikePrice),
        expiration_date: expirationDate,
        option_type: optionType === 'call' ? 'C' : 'P',
      };
    }

    try {
      await onBuyHolding(payload);
      setSuccess(`Successfully purchased ${payload.quantity} of ${payload.symbol}.`);
      setSymbol('');
      setPrice('');
      setQuantity('');
      setStrikePrice('');
      setExpirationDate('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to execute transaction.');
    }
  };
  
  const handleDepositSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const amount = parseFloat(depositAmount);

    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    try {
      await onAddDeposit(amount);
      setSuccess(`Successfully deposited $${amount.toFixed(2)}.`);
      setDepositAmount('');
    } catch (err: any) {
      setError(err.message || 'Failed to add deposit.');
    }
  };

  const buttonClass = (type: string) => 
    `w-full py-2 px-4 rounded-md font-semibold transition-colors text-sm ${actionType === type ? 'bg-sky-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`;

  const isAmountInvalid = parseFloat(depositAmount) <= 0 || isNaN(parseFloat(depositAmount));

  return (
    // MODIFIED: Main container now has fixed height and flexbox layout to match other panels.
    <div className="bg-white rounded-lg shadow-md flex flex-col h-[489px] shadow-md px-6 py-3">
      {/* MODIFIED: Added a header that matches the other panels. */}
      <h2 className="text-xl mb-1 pb-3 border-b border-gray-200">Transactions</h2>
      
      {/* MODIFIED: Wrapped content in a scrollable div with padding. */}
      <div className="flex-grow overflow-auto py-2">
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button onClick={() => setActionType('stock')} className={buttonClass('stock')}>Buy Stock</button>
          <button onClick={() => setActionType('option')} className={buttonClass('option')}>Buy Option</button>
          <button onClick={() => setActionType('deposit')} className={buttonClass('deposit')}>Deposit</button>
        </div>

        {/* --- BUYING FORM --- */}
        {actionType !== 'deposit' && (
          <form onSubmit={handleBuySubmit} className="space-y-3">
            <input type="text" value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="Symbol" className="py-1.5 px-3 border border-gray-300 rounded-md w-full" required />
            
            {isOption && (
              <div className="grid grid-cols-3 gap-3">
                <select value={optionType} onChange={(e) => setOptionType(e.target.value as 'call' | 'put')} className="py-1.5 px-2 border border-gray-300 rounded-md w-full">
                  <option value="call">Call</option>
                  <option value="put">Put</option>
                </select>
                <input type="number" value={strikePrice} onChange={(e) => setStrikePrice(e.target.value)} placeholder="Strike" className="py-1.5 px-3 border border-gray-300 rounded-md w-full" step="0.01" required />
                <input type="date" value={expirationDate} onChange={(e) => setExpirationDate(e.target.value)} className="py-1.5 px-3 border border-gray-300 rounded-md w-full" required />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder={isOption ? 'Contracts' : 'Shares'} className="py-1.5 px-3 border border-gray-300 rounded-md w-full" step={isOption ? "1" : "0.01"} required />
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={isOption ? 'Premium' : 'Price Per Share'} className="py-1.5 px-3 border border-gray-300 rounded-md w-full" step="0.01" required />
            </div>

            <div className="!mt-4 pt-3 border-t border-gray-200 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Total Cost:</span>
                <span className="font-medium text-gray-800">${totalCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Free Cash After Purchase:</span>
                <span className={`font-medium ${canAfford ? 'text-gray-800' : 'text-red-500'}`}>${cashAfterPurchase.toFixed(2)}</span>
              </div>
            </div>
            
            <button type="submit" disabled={!canAfford || totalCost === 0} className="w-full bg-sky-600 text-white py-1.5 rounded-md hover:bg-sky-700 transition font-semibold text-[15px] disabled:bg-gray-400 disabled:cursor-not-allowed">
              Execute Buy
            </button>
          </form>
        )}

        {/* --- DEPOSIT FORM --- */}
        {actionType === 'deposit' && (
          <form onSubmit={handleDepositSubmit} className="space-y-4 pt-2">
            <input
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder="Deposit Amount"
              className="py-1.5 px-3 border border-gray-300 rounded-md w-full"
              step="0.01"
              required
            />
            <button 
              type="submit" 
              className="w-full bg-sky-600 text-white py-1.5 rounded-md hover:bg-sky-700 transition font-semibold text-[15px] disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={isAmountInvalid} // Add this line to disable the button when the amount is invalid
            >
              Add Deposit
            </button>
          </form>
        )}

        {error && <p className="text-sm text-red-600 text-center mt-2">{error}</p>}
        {success && <p className="text-sm text-green-600 text-center mt-2">{success}</p>}
      </div>
    </div>
  );
};

export default TransactionPanel;