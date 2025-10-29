// src/components/HoldingsTable.tsx
import type { Holding } from '../types';

interface HoldingsTableProps {
  holdings: any[]; // Accept a flexible array for grouped data
  onEdit: (holding: Holding) => void;
  plDisplayMode: 'amount' | 'percentage';
  onPlHeaderClick: () => void;
  collapsedGroups: Set<string>;
  onGroupHeaderClick: (symbol: string) => void;
}

const HoldingsTable = ({ holdings, onEdit, plDisplayMode, onPlHeaderClick, collapsedGroups, onGroupHeaderClick }: HoldingsTableProps) => {
  if (holdings.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4 pb-3 border-b border-gray-200">Current Holdings</h2>
        <p className="text-center text-gray-500 py-8">No holdings yet. Add one below to get started.</p>
      </div>
    );
  }

  return (
    // MODIFIED: Reduced height to 480px
    <div className="bg-white rounded-lg shadow-md px-6 py-3 flex flex-col h-[489px]">
      <h2 className="text-xl mb-2 pb-3 border-b border-gray-200">Current Holdings</h2>
      <div className="overflow-auto flex-grow">
        <table className="w-full text-left table-fixed min-w-[600px]">
          <thead className="sticky top-0 bg-white shadow-sm">
            <tr className="text-gray-500 text-sm font-large">
              <th className="py-3 px-3 w-1/6">Symbol</th>
              <th className="py-3 px-3 w-1/6">Price</th>
              <th className="py-3 px-3 w-1/6">Cost</th>
              <th className="py-3 px-3 w-[12%]">Positions</th>
              <th 
                className="py-3 px-3 w-1/6 text-right cursor-pointer select-none transition-colors hover:text-gray-600"
                onClick={onPlHeaderClick}
                title="Click to toggle between amount and percentage"
              >
                Profit/Loss
              </th>
              <th className="py-3 px-3 w-1/6 text-right">Allocation</th>
              <th className="py-3 px-3 w-[8%]">Edit</th>
            </tr>
          </thead>
          <tbody>
            {holdings.map((holding) => {
              const isProfit = holding.profit_loss >= 0;

              // --- RENDER GROUP HEADER ROW ---
              if (holding.type === 'group-header') {
                const isCollapsed = collapsedGroups.has(holding.instrument_name);
                return (
                  <tr 
                    key={holding.id}
                    className="border-t border-gray-200 font-semibold text-gray-800 cursor-pointer hover:bg-gray-100"
                    onClick={() => onGroupHeaderClick(holding.instrument_name)}
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center">
                        {holding.instrument_name}
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className={`h-4 w-4 ml-2 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-gray-400 font-normal text-center">—</td>
                    <td className="py-3 px-3 text-gray-400 font-normal text-center">—</td>
                    <td className="py-3 px-3 text-gray-400 font-normal text-center">—</td>
                    <td className={`py-3 px-3 text-right ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                      {plDisplayMode === 'amount'
                        ? `${isProfit ? '+' : ''}$${holding.profit_loss.toFixed(2)}`
                        : `${isProfit ? '+' : ''}${holding.profit_loss_percentage.toFixed(2)}%`
                      }
                    </td>
                    <td className="py-3 px-3 text-right font-medium">
                      {holding.allocation.toFixed(2)}%
                    </td>
                    <td className="py-3 px-3"></td>
                  </tr>
                );
              }

              // --- RENDER SINGLE OR GROUP CHILD ROW ---
              const isChild = holding.type === 'group-child';
              return (
                <tr key={holding.id} className="border-t border-gray-200">
                  <td className={`py-4 px-3 font-semibold ${isChild ? 'pl-8' : ''}`}>
                    {holding.instrument_name}
                  </td>
                  <td className="py-4 px-3">${holding.current_price.toFixed(2)}</td>
                  <td className="py-4 px-3">${parseFloat(holding.cost_basis).toFixed(2)}</td>
                  <td className="py-4 px-3">{parseFloat(holding.quantity)}</td>
                  <td className={`py-4 px-3 font-bold text-right ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                    {plDisplayMode === 'amount'
                      ? `${isProfit ? '+' : ''}$${holding.profit_loss.toFixed(2)}`
                      : `${isProfit ? '+' : ''}${holding.profit_loss_percentage.toFixed(2)}%`
                    }
                  </td>
                  <td className="py-4 px-3 text-right font-medium text-gray-600">
                    {holding.allocation.toFixed(2)}%
                  </td>
                  <td className="py-4 px-3 text-center">
                    <button onClick={() => onEdit(holding)} className="text-gray-400 cursor-pointer hover:text-gray-600 p-1">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.39 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HoldingsTable;