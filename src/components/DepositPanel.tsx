import { useState, type FormEvent } from 'react';

interface DepositPanelProps {
  onAddDeposit: (amount: number) => Promise<void>;
}

const DepositPanel = ({ onAddDeposit }: DepositPanelProps) => {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const depositAmount = parseFloat(amount);

    if (isNaN(depositAmount) || depositAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    try {
      await onAddDeposit(depositAmount);
      setSuccess(`Successfully deposited $${depositAmount.toFixed(2)}.`);
      setAmount('');
    } catch (err: any) {
      setError(err.message || 'Failed to add deposit.');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mt-6">
      <h3 className="text-lg font-semibold mb-3 text-gray-700">Manage Deposits</h3>
      <form onSubmit={handleSubmit} className="flex items-center gap-4">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Deposit Amount"
          className="py-1 px-2 border border-gray-300 rounded-md w-full"
          step="0.01"
          required
        />
        <button type="submit" className="bg-sky-600 text-white py-1 px-4 rounded-md hover:bg-sky-700 transition font-semibold text-[15px]">
          Add Deposit
        </button>
      </form>
      {error && <p className="text-sm text-red-600 text-center mt-2">{error}</p>}
      {success && <p className="text-sm text-green-600 text-center mt-2">{success}</p>}
    </div>
  );
};

export default DepositPanel;
