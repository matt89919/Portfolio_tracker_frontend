import { useState, useEffect, type FormEvent } from 'react';

interface AddHoldingFormProps {
  onBuyHolding: (payload: any) => Promise<void>;
  freeCash: number;
}

const AddHoldingForm = ({ onBuyHolding, freeCash }: AddHoldingFormProps) => {
  const [holdingType, setHoldingType] = useState<'stock' | 'option'>('stock');
  
  // Form fields
  const [symbol, setSymbol] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [optionType, setOptionType] = useState<'call' | 'put'>('call');
  const [strikePrice, setStrikePrice] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Real-time calculation
  const isOption = holdingType === 'option';
  const multiplier = isOption ? 100 : 1;
  const totalCost = (parseFloat(price) || 0) * (parseFloat(quantity) || 0) * multiplier;
  const cashAfterPurchase = freeCash - totalCost;
  const canAfford = cashAfterPurchase >= 0;

  // Clear form fields when the holding type changes
  useEffect(() => {
    setSymbol('');
    setPrice('');
    setQuantity('');
    setOptionType('call');
    setStrikePrice('');
    setExpirationDate('');
    setError(null);
    setSuccess(null);
  }, [holdingType]);

  const handleSubmit = async (e: FormEvent) => {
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
      if (!strikePrice || !expirationDate) {
        setError('Strike price and expiration date are required for options.');
        return;
      }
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
      // Reset fields
      setSymbol('');
      setPrice('');
      setQuantity('');
      setStrikePrice('');
      setExpirationDate('');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to execute transaction.');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mt-6">
      <h3 className="text-lg font-semibold mb-3 text-gray-700">Buy Holding</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Row 1: Type and Symbol */}
        <div className="grid grid-cols-3 gap-4">
          <select value={holdingType} onChange={(e) => setHoldingType(e.target.value as 'stock' | 'option')} className="py-1 px-2 border border-gray-300 rounded-md w-full">
            <option value="stock">Stock</option>
            <option value="option">Option</option>
          </select>
          <input type="text" value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="Symbol" className="col-span-2 py-1 px-2 border border-gray-300 rounded-md w-full" required />
        </div>

        {/* Row 2: Instrument Details */}
        <div className={`grid gap-4 ${isOption ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {isOption && (
            <>
              <select value={optionType} onChange={(e) => setOptionType(e.target.value as 'call' | 'put')} className="py-1 px-2 border border-gray-300 rounded-md w-full">
                <option value="call">Call</option>
                <option value="put">Put</option>
              </select>
              <input type="number" value={strikePrice} onChange={(e) => setStrikePrice(e.target.value)} placeholder="Strike" className="py-1 px-2 border border-gray-300 rounded-md w-full" step="0.01" required />
              <input type="date" value={expirationDate} onChange={(e) => setExpirationDate(e.target.value)} className="py-1 px-2 border border-gray-300 rounded-md w-full" required />
            </>
          )}
          {!isOption && (
            <>
              <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Shares" className="py-1 px-2 border border-gray-300 rounded-md w-full" step="0.01" required />
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price Per Share" className="py-1 px-2 border border-gray-300 rounded-md w-full" step="0.01" required />
            </>
          )}
        </div>

        {isOption && (
          <div className="grid grid-cols-2 gap-4">
            <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Contracts" className="py-1 px-2 border border-gray-300 rounded-md w-full" step="1" required />
            <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Premium" className="py-1 px-2 border border-gray-300 rounded-md w-full" step="0.01" required />
          </div>
        )}

        {/* Calculation Summary */}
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
        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        {success && <p className="text-sm text-green-600 text-center">{success}</p>}
      </form>
    </div>
  );
};

export default AddHoldingForm;

