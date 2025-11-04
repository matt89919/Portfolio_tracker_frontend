import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Legend, Line } from 'recharts';

// The data structure for each point on the chart, including the benchmark
interface CombinedHistoryPoint {
  date: number;
  portfolio: number;
  benchmark: number;
}

interface SummaryPanelProps {
  totalValue: number;
  dailyPl: number;
  dailyPlPercent: number;
  totalPl: number;
  totalPlPercent: number;
  totalDeposits: number;
  freeCash: number;
  returnOnDeposit: number;
  history: CombinedHistoryPoint[]; // This prop now expects the combined data
}

const SummaryPanel = ({ 
  totalValue, dailyPl, dailyPlPercent, totalPl, totalPlPercent, 
  totalDeposits, freeCash, returnOnDeposit, history 
}: SummaryPanelProps) => {

  const isDailyGain = dailyPl >= 0;
  const isTotalGain = totalPl >= 0;
  const isReturnOnDepositGain = returnOnDeposit >= 0;
  
  // Determine chart color based on the portfolio's final performance
  const lastPortfolioPoint = history.length > 0 ? history[history.length - 1].portfolio : 100;
  const isChartGain = lastPortfolioPoint >= 100;

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  };
  
  const formatSignedCurrency = (value: number) => {
    const sign = value >= 0 ? '+' : '-';
    return `${sign}${formatCurrency(Math.abs(value))}`;
  };

  const formatSignedPercent = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  }

  const formatLabelDate = (timestamp: number) => {
    if (typeof timestamp !== 'number') return '';
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { timeZone: 'UTC' });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-3">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {/* Column 1: Core Metrics */}
        <div className="py-1 px-4 lg:border-r lg:border-gray-200">
          <div className="mb-4 h-12 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Total Market Value</p>
            <p className="text-2xl font-semibold text-gray-800 tracking-tight">{formatCurrency(totalValue)}</p>
          </div>
          <div className="mb-4 h-12 flex flex-col justify-center">
              <p className="text-sm text-gray-500 font-medium">Free Cash</p>
              <p className="text-2xl font-semibold text-gray-800 tracking-tight">{formatCurrency(freeCash)}</p>
          </div>
          <div className="mb-0 h-12 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Total Deposits</p>
            <p className="text-2xl font-semibold text-gray-800 tracking-tight">{formatCurrency(totalDeposits)}</p>
          </div>
        </div>

        {/* Column 2: P/L Metrics */}
        <div className="py-1 px-4 lg:border-r lg:border-gray-200">
          <div className="mb-4 h-12 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Day's P/L</p>
            <div className={`text-xl font-semibold ${isDailyGain ? 'text-green-600' : 'text-red-600'}`}>
              <span>{formatSignedCurrency(dailyPl)}</span>
              <span className="text-base font-medium ml-2">({formatSignedPercent(dailyPlPercent)})</span>
            </div>
          </div>
          <div className="mb-4 h-12 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Unrealized P/L</p>
            <div className={`text-xl font-semibold ${isTotalGain ? 'text-green-600' : 'text-red-600'}`}>
              <span>{formatSignedCurrency(totalPl)}</span>
              <span className="text-base font-medium ml-2">({formatSignedPercent(totalPlPercent)})</span>
            </div>
          </div>
           <div className="mb-0 h-12 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Return on Deposit</p>
             <div className={`text-xl font-semibold ${isReturnOnDepositGain ? 'text-green-600' : 'text-red-600'}`}>
                <span>{formatSignedPercent(returnOnDeposit)}</span>
             </div>
          </div>
        </div>

        {/* Column 3: Performance Chart */}
        <div className="h-48 p-2 col-span-1 md:col-span-2 lg:col-span-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="chartColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isChartGain ? "#10B981" : "#EF4444"} stopOpacity={0.4}/>
                  <stop offset="95%" stopColor={isChartGain ? "#10B981" : "#EF4444"} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <Tooltip
                contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '0.5rem' }}
                labelFormatter={formatLabelDate}
                formatter={(value: number, name: string) => [`${value.toFixed(2)}`, name]}
              />
              <XAxis dataKey="date" type="number" domain={['dataMin', 'dataMax']} hide />
              <YAxis domain={['auto', 'auto']} hide />
              <Legend verticalAlign="top" height={36} iconType="plainline" />
              <ReferenceLine y={100} stroke="#a1a1aa" strokeDasharray="3 3" />
              
              <Area 
                type="monotone" 
                dataKey="portfolio" 
                name="My Portfolio"
                stroke={isChartGain ? "#10B981" : "#EF4444"} 
                fill="url(#chartColor)" 
                strokeWidth={2} 
              />
              
              <Line 
                type="monotone" 
                dataKey="benchmark" 
                name="S&P 500"
                stroke="#4f46e5" 
                strokeWidth={2}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default SummaryPanel;