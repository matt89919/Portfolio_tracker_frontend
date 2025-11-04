import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import HoldingsTable from './components/HoldingsTable';
import PortfolioChart from './components/PortfolioChart';
import TransactionPanel from './components/TransactionPanel'; 
import EditHoldingModal from './components/EditHoldingModal';
import MarketStatus from './components/MarketStatus';
import SummaryPanel from './components/SummaryPanel';
import type { Holding, HoldingFromAPI, StockFromAPI, OptionFromAPI, PortfolioHistoryPoint, Deposit, PortfolioSummaryData } from './types';

// Define a new type for the benchmark data point from the backend
interface BenchmarkHistoryPoint {
  date: string;
  price: number;
}

// Define the shape for the combined, indexed data used by the chart
interface CombinedHistoryPoint {
  date: number; // Keep as timestamp for recharts
  portfolio: number;
  benchmark: number;
}

const apiClient = axios.create({ baseURL: 'http://localhost:8000/api' });

interface PortfolioSummary {
  totalValue: number;
  dailyPl: number;
  dailyPlPercent: number;
  totalPl: number;
  totalPlPercent: number;
  totalDeposits: number;
  freeCash: number;
}

function App() {
  const [allHoldings, setAllHoldings] = useState<any[]>([]);
  const [chartHoldings, setChartHoldings] = useState<Holding[]>([]);
  const [summaryData, setSummaryData] = useState<PortfolioSummary>({
    totalValue: 0,
    dailyPl: 0,
    dailyPlPercent: 0,
    totalPl: 0,
    totalPlPercent: 0,
    totalDeposits: 0,
    freeCash: 0,
  });
  const [realizedSummary, setRealizedSummary] = useState<PortfolioSummaryData>({ total_deposits: 0, total_realized_gains: 0, free_cash: 0 });
  const [combinedHistory, setCombinedHistory] = useState<CombinedHistoryPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  const [plDisplayMode, setPlDisplayMode] = useState<'amount' | 'percentage'>('percentage');
  const [collapsedGroups, setCollapsedGroups] = useState(new Set<string>());

  const togglePlDisplayMode = () => {
    setPlDisplayMode(prevMode => (prevMode === 'amount' ? 'percentage' : 'amount'));
  };

  const toggleGroupCollapse = (symbol: string) => {
    setCollapsedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(symbol)) {
        newSet.delete(symbol);
      } else {
        newSet.add(symbol);
      }
      return newSet;
    });
  };
  
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [holdingsRes, stocksRes, optionsRes, historyRes, depositsRes, summaryRes, benchmarkRes] = await Promise.all([
        apiClient.get<HoldingFromAPI[]>('/holdings/'),
        apiClient.get<StockFromAPI[]>('/stocks/'),
        apiClient.get<OptionFromAPI[]>('/options/'),
        apiClient.get<{ date: string; value: number }[]>('/portfolio-history/'),
        apiClient.get<Deposit[]>('/deposits/'),
        apiClient.get<PortfolioSummaryData>('/portfolio-summary/'),
        apiClient.get<BenchmarkHistoryPoint[]>('/benchmark-history/'),
      ]);

      setRealizedSummary(summaryRes.data);

      const portfolioHistory = historyRes.data;
      const benchmarkHistory = benchmarkRes.data;

      // --- CORRECTED: Logic to properly align the starting baselines ---
      if (portfolioHistory && portfolioHistory.length > 0) {
        const portfolioBaseline = portfolioHistory[0].value;
        const portfolioStartDate = portfolioHistory[0].date;
        
        // Find the first benchmark data point that is on or after your portfolio's start date
        const firstRelevantBenchmarkPoint = benchmarkHistory.find(b => b.date >= portfolioStartDate);
        
        // Use this point's price as the true baseline for the S&P 500
        const benchmarkBaseline = firstRelevantBenchmarkPoint ? firstRelevantBenchmarkPoint.price : 1;

        const benchmarkMap = new Map(benchmarkHistory.map(b => [b.date, b.price]));
        let lastKnownBenchmarkPrice = benchmarkBaseline; // Start with the correct baseline

        const combinedData = portfolioHistory.map(point => {
          let currentBenchmarkPrice = benchmarkMap.get(point.date);
          
          if (currentBenchmarkPrice) {
            lastKnownBenchmarkPrice = currentBenchmarkPrice;
          } else {
            currentBenchmarkPrice = lastKnownBenchmarkPrice;
          }
          
          return {
              date: new Date(point.date + 'T00:00:00Z').getTime(),
              portfolio: portfolioBaseline > 0 ? (point.value / portfolioBaseline) * 100 : 100,
              benchmark: benchmarkBaseline > 0 ? (currentBenchmarkPrice / benchmarkBaseline) * 100 : 100,
          };
        });
        setCombinedHistory(combinedData);
      }

      const totalDeposits = depositsRes.data.reduce((sum, deposit) => sum + Number(deposit.amount), 0);

      const priceMap = new Map<string, { current: number; previous: number }>();
      stocksRes.data.forEach(stock => {
        if (stock.last_price) {
          const currentPrice = parseFloat(stock.last_price);
          const previousPrice = stock.previous_close ? parseFloat(stock.previous_close) : currentPrice;
          priceMap.set(stock.instrument_name, { current: currentPrice, previous: previousPrice });
        }
      });
      optionsRes.data.forEach(option => {
        if (option.last_price) {
          const currentPrice = parseFloat(option.last_price);
          const previousPrice = option.previous_close ? parseFloat(option.previous_close) : currentPrice;
          priceMap.set(option.instrument_name, { current: currentPrice, previous: previousPrice });
        }
      });

      let totalPortfolioValue = 0;
      let totalPreviousValue = 0;
      let totalHoldingsCost = 0;

      const holdingsWithValues = holdingsRes.data.map(h => {
        const isOption = h.instrument_name.includes(' ');
        const prices = priceMap.get(h.instrument_name) || { current: 0, previous: 0 };
        
        let display_instrument_name = h.instrument_name;
        if (isOption) {
            const parts = h.instrument_name.split(' ');
            const strikeIndex = parts.findIndex(p => p.startsWith('$'));
            if (strikeIndex !== -1) {
                const strikePart = parts[strikeIndex];
                const strikeValue = parseFloat(strikePart.substring(1));
                if (!isNaN(strikeValue)) {
                    parts[strikeIndex] = `$${strikeValue.toFixed(2)}`;
                    display_instrument_name = parts.join(' ');
                }
            }
        }

        const multiplier = isOption ? 100 : 1;
        const quantity = parseFloat(h.quantity) || 0;
        const cost_basis = parseFloat(h.cost_basis) || 0;
        
        const current_value = prices.current * quantity * multiplier;
        const previous_value = prices.previous * quantity * multiplier;
        const total_cost = cost_basis * quantity * multiplier;
        const profit_loss = current_value - total_cost;
        const profit_loss_percentage = total_cost > 0 ? (profit_loss / total_cost) * 100 : 0;
        
        totalPortfolioValue += current_value;
        totalPreviousValue += previous_value;
        totalHoldingsCost += total_cost;
        
        return { 
          ...h, 
          instrument_name: display_instrument_name,
          current_price: prices.current,
          current_value, 
          total_cost, 
          profit_loss, 
          profit_loss_percentage 
        };
      });

      const freeCash = summaryRes.data.free_cash + 709.89;  // for those transactions before the free cash feature
      const totalPl = totalPortfolioValue - totalHoldingsCost;
      const totalPlPercent = totalHoldingsCost > 0 ? (totalPl / totalHoldingsCost) * 100 : 0;
      const dailyPl = totalPortfolioValue - totalPreviousValue;
      const dailyPlPercent = totalPreviousValue > 0 ? (dailyPl / totalPreviousValue) * 100 : 0;
      
      setSummaryData({ totalValue: totalPortfolioValue, dailyPl, dailyPlPercent, totalPl, totalPlPercent, totalDeposits, freeCash });

      const holdingsWithAllocation = holdingsWithValues.map(h => ({
        ...h,
        allocation: totalPortfolioValue > 0 ? (h.current_value / totalPortfolioValue) * 100 : 0
      }));

      const holdingsBySymbol = holdingsWithAllocation.reduce((acc, holding) => {
        const symbol = holding.instrument_name.split(' ')[0];
        if (!acc[symbol]) acc[symbol] = [];
        acc[symbol].push(holding);
        return acc;
      }, {} as Record<string, any[]>);

      const sortableGroups = Object.keys(holdingsBySymbol).map(symbol => {
        const groupHoldings = holdingsBySymbol[symbol];
        const totalAllocation = groupHoldings.reduce((sum, h) => sum + h.allocation, 0);
        return { symbol, totalAllocation, holdings: groupHoldings };
      });

      sortableGroups.sort((a, b) => b.totalAllocation - a.totalAllocation);

      const defaultCollapsedSymbols = sortableGroups
        .filter(group => group.holdings.length > 1) // Find all symbols that are group headers
        .map(group => group.symbol); // Get an array of just the symbol strings
      
      setCollapsedGroups(new Set(defaultCollapsedSymbols));

      const groupedData: any[] = [];
      sortableGroups.forEach(group => {
        if (group.holdings.length > 1) {
          const totalProfitLoss = group.holdings.reduce((sum, h) => sum + h.profit_loss, 0);
          const totalCost = group.holdings.reduce((sum, h) => sum + h.total_cost, 0);
          const totalProfitLossPercentage = totalCost > 0 ? (totalProfitLoss / totalCost) * 100 : 0;

          groupedData.push({
            id: `group-${group.symbol}`,
            type: 'group-header',
            instrument_name: group.symbol,
            profit_loss: totalProfitLoss,
            profit_loss_percentage: totalProfitLossPercentage,
            allocation: group.totalAllocation,
          });
          group.holdings.forEach(child => groupedData.push({ ...child, type: 'group-child' }));
        } else {
          groupedData.push({ ...group.holdings[0], type: 'single' });
        }
      });
      
      setChartHoldings(holdingsWithAllocation.sort((a, b) => b.allocation - a.allocation));
      setAllHoldings(groupedData);
      
    } catch (err) {
      setError("Failed to load data. Is the backend running and port-forwarded?");
      console.error("Failed to fetch data", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const returnOnDeposit = realizedSummary.total_deposits > 0 
    ? ((realizedSummary.total_realized_gains + summaryData.totalPl) / summaryData.totalDeposits) * 100 
    : 0;

  const handleAddDeposit = async (amount: number) => {
    await apiClient.post('/deposits/', { amount });
    fetchData(); 
  };
  
  const handleBuyHolding = async (payload: any) => {
    await apiClient.post('/transactions/', payload);
    fetchData();
  };

  const handleSellHolding = async (payload: any) => {
    await apiClient.post('/transactions/', payload);
    fetchData();
  };

  const visibleHoldings = useMemo(() => {
    if (collapsedGroups.size === 0) return allHoldings;
    
    return allHoldings.filter(holding => {
      if (holding.type === 'group-child') {
        const symbol = holding.instrument_name.split(' ')[0];
        return !collapsedGroups.has(symbol);
      }
      return true;
    });
  }, [allHoldings, collapsedGroups]);

  if (loading) return <p className="text-center text-gray-500 mt-10">Loading portfolio...</p>;

  return (
    <div className="bg-gray-100 min-h-screen py-4 px-6 font-sans">
      <div className="max-w-8xl mx-auto">
        <div className="relative mb-4">
          <MarketStatus />
          <h1 className="text-3xl text-center text-gray-800">Portfolio</h1>
        </div>
        
        {error && <p className="text-center text-red-500 bg-red-100 p-3 rounded-md">{error}</p>}
        {!loading && !error && (
          <>
            <SummaryPanel {...summaryData} history={combinedHistory} returnOnDeposit={returnOnDeposit} />
            <div className="grid grid-cols-1 lg:grid-cols-7 gap-7 mt-6">
              <div className="lg:col-span-2">
                <PortfolioChart holdings={chartHoldings} />
              </div>
              <div className="lg:col-span-3">
                <HoldingsTable
                  holdings={visibleHoldings}
                  onEdit={setEditingHolding}
                  plDisplayMode={plDisplayMode}
                  onPlHeaderClick={togglePlDisplayMode}
                  collapsedGroups={collapsedGroups}
                  onGroupHeaderClick={toggleGroupCollapse}
                />
              </div>
              <div className="lg:col-span-2">
                <TransactionPanel 
                  onBuyHolding={handleBuyHolding} 
                  onAddDeposit={handleAddDeposit} 
                  freeCash={summaryData.freeCash} 
                />
              </div>
            </div>
          </>
        )}
      </div>

      <EditHoldingModal
        holding={editingHolding}
        onClose={() => setEditingHolding(null)}
        onSell={handleSellHolding}
      />
    </div>
  );
}

export default App;