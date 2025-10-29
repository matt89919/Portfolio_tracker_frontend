import { useState, useEffect, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Holding } from '../types';

interface EditHoldingModalProps {
  holding: Holding | null;
  onClose: () => void;
  onSell: (payload: any) => Promise<void>;
}

const modalRoot = document.getElementById('modal-root') || document.body;

const EditHoldingModal = ({ holding, onClose, onSell }: EditHoldingModalProps) => {
  const [sellQuantity, setSellQuantity] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (holding) {
      // Pre-fill the current market price as a default sell price
      setSellPrice(String(holding.current_price.toFixed(2)));
      // Default to selling the entire position
      setSellQuantity(String(parseFloat(holding.quantity)));
      setError(null);
    }
  }, [holding]);

  if (!holding) return null;

  const handleSell = async (e: FormEvent, sellAll = false) => {
    e.preventDefault();
    setError(null);
    
    const quantityToSell = sellAll ? parseFloat(holding.quantity) : parseFloat(sellQuantity);
    const price = parseFloat(sellPrice);

    if (isNaN(quantityToSell) || quantityToSell <= 0 || isNaN(price) || price < 0) {
      setError('Please enter a valid quantity and price.');
      return;
    }

    if (quantityToSell > parseFloat(holding.quantity)) {
      setError(`You cannot sell more than you own (${holding.quantity} shares/contracts).`);
      return;
    }

    const isOption = holding.instrument_name.includes(' ');
    const parts = holding.instrument_name.split(' ');
    const symbol = parts[0];

    let payload: any = {
      transaction_type: 'sell',
      symbol: symbol,
      quantity: quantityToSell,
      price: price,
    };

    if (isOption) {
      // Reconstruct option details for the backend
      payload = {
        ...payload,
        strike_price: parseFloat(parts.find(p => p.startsWith('$'))?.substring(1) || '0'),
        expiration_date: new Date(parts[parts.length - 2]).toISOString().split('T')[0], // This is an approximation
        option_type: parts[parts.length - 1] === 'Call' ? 'C' : 'P',
      }
    }

    try {
      await onSell(payload);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to execute sell transaction.');
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-10 bg-black bg-opacity-50 flex justify-center items-center">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 className="text-2xl font-semibold mb-4">Sell Holding: {holding.instrument_name}</h2>
        <form onSubmit={handleSell}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Quantity to Sell</label>
              <input
                type="number"
                value={sellQuantity}
                onChange={(e) => setSellQuantity(e.target.value)}
                className="mt-1 p-2 border border-gray-300 rounded-md w-full"
                step="0.01"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Price Per Share/Contract</label>
              <input
                type="number"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                className="mt-1 p-2 border border-gray-300 rounded-md w-full"
                step="0.01"
                required
              />
            </div>
          </div>
          {error && <p className="text-sm text-red-600 text-center mt-3">{error}</p>}
          <div className="mt-6 flex justify-between">
            <button
              type="button"
              onClick={(e) => handleSell(e, true)}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 font-semibold"
            >
              Sell All
            </button>
            <div className="space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 font-semibold"
              >
                Sell
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    modalRoot
  );
};

export default EditHoldingModal;
