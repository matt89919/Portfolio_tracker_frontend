export interface Holding {
  id: number;
  instrument_name: string;
  quantity: string; // Keep as string if API sends it this way
  cost_basis: string; // Keep as string if API sends it this way
  // Fields calculated on the frontend
  current_price: number;
  current_value: number;
  profit_loss: number;
  profit_loss_percentage: number;
  allocation: number;
  total_cost: number;
}

// Data directly from /api/holdings/
export interface HoldingFromAPI {
  id: number;
  instrument_name: string;
  quantity: string;
  cost_basis: string;
}

// Data directly from /api/stocks/
export interface StockFromAPI {
  symbol: string;
  name: string | null;
  last_price: string | null;
  previous_close: string | null;
  instrument_name: string; // Matches the source='symbol' in serializer
}

// Data directly from /api/options/
export interface OptionFromAPI {
  id: number;
  instrument_name: string; // From __str__ method
  last_price: string | null;
  previous_close: string | null;
  underlying_stock: number; // ID of the related stock
  strike_price: string;
  expiration_date: string; // YYYY-MM-DD format
  option_type: 'C' | 'P';
}

// Data point for the performance chart from /api/portfolio-history/
export interface PortfolioHistoryPoint {
  date: number; // Changed to number (timestamp) for recharts
  value: number; // This is the indexed value (calculated on frontend)
}

// Data directly from /api/deposits/
export interface Deposit {
  id: number;
  amount: string; // API sends DecimalField as string
  date: string; // ISO format datetime string
}

// Data directly from /api/transactions/ (useful for a future history view)
export interface Transaction {
  id: number;
  transaction_type: 'buy' | 'sell';
  quantity: string;
  price: string;
  date: string; // ISO format datetime string
  // Note: Instrument details are not directly included here by default
}

// Data directly from /api/portfolio-summary/
export interface PortfolioSummaryData {
  total_deposits: number; // Backend sends Decimal as number/string, frontend parses
  total_realized_gains: number;
  free_cash: number; // Added this field to match backend response
}

export interface BenchmarkHistoryPoint {
  date: string;
  price: number;
}

// Update the PortfolioHistoryPoint to include the benchmark
export interface CombinedHistoryPoint {
  date: number;
  portfolio: number;
  benchmark: number;
}