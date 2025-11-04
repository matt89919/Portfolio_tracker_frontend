// src/components/PortfolioChart.tsx
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { Holding } from '../types';
import React, { useRef, useState, useEffect } from 'react'; // Import useRef, useState, useEffect

interface PortfolioChartProps {
  holdings: Holding[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', '#FF4560', '#3e95cd', '#8e5ea2', '#3cba9f', '#e8c3b9', '#c45850'];

const renderCustomizedLabel = (props: any) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent, payload } = props;
  const RADIAN = Math.PI / 180;

  if (percent < 0.01) return null; 

  const displayName = payload.instrument_name.includes(' ')
    ? payload.instrument_name.split(' ')[0]
    : payload.instrument_name;

  if (percent >= 0.07) {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.65;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        textAnchor="middle"
        fill="white"
        dominantBaseline="central"
      >
        <tspan x={x} dy="-0.7em" fontSize="11px" fontWeight="semibold">
          {displayName}
        </tspan>
        <tspan x={x} dy="1.4em" fontSize="10px" opacity={0.8}>
          {`${(percent * 100).toFixed(1)}%`}
        </tspan>
      </text>
    );
  }

  // Adjusted lineRadiusStart to be relative to outerRadius, giving more space
  const lineRadiusStart = outerRadius + (outerRadius * 0.1); // Start line a bit further out
  
  const sx = cx + (outerRadius + 5) * Math.cos(-midAngle * RADIAN);
  const sy = cy + (outerRadius + 5) * Math.sin(-midAngle * RADIAN);
  const mx = cx + lineRadiusStart * Math.cos(-midAngle * RADIAN);
  const my = cy + lineRadiusStart * Math.sin(-midAngle * RADIAN);
  
  // Adjusted text offset to be relative and proportional
  const textOffset = Math.cos(-midAngle * RADIAN) > 0 ? 10 : -10; // More space for text
  const ex = mx + textOffset; // Keep line shorter
  const ey = my;
  const textAnchor = Math.cos(-midAngle * RADIAN) > 0 ? 'start' : 'end';

  return (
    <g>
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={props.fill} fill="none" opacity={0.7} />
      <circle cx={sx} cy={sy} r={2} fill={props.fill} stroke="none" />
      <text x={ex + (Math.cos(-midAngle * RADIAN) > 0 ? 3 : -3)} y={ey} textAnchor={textAnchor} fill="#374151" dominantBaseline="central">
        <tspan fontSize="11px" fontWeight="bold" fill={props.fill}>{displayName}</tspan>
        <tspan fontSize="10px" fill="#6b7280">{` (${(percent * 100).toFixed(1)}%)`}</tspan>
      </text>
    </g>
  );
};


const PortfolioChart = ({ holdings }: PortfolioChartProps) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartSize, setChartSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateSize = () => {
      if (chartRef.current) {
        setChartSize({
          width: chartRef.current.clientWidth,
          height: chartRef.current.clientHeight,
        });
      }
    };

    updateSize(); // Set initial size
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Calculate outerRadius dynamically based on the smaller dimension of the container
  const dynamicOuterRadius = Math.min(chartSize.width, chartSize.height) / 2 * 0.7; // Use 70% of half the smallest dimension

  return (
    <div className="bg-white rounded-lg shadow-md px-6 py-3 h-[489px]">
      <h2 className="text-xl mb-4 pb-3 border-b border-gray-200">Portfolio Allocation</h2>
      {/* Attach ref to the div that contains ResponsiveContainer */}
      <div ref={chartRef} style={{ width: '100%', height: 400 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={holdings}
              dataKey="current_value"
              nameKey="instrument_name"
              cx="40%"
              cy="50%"
              outerRadius={dynamicOuterRadius} // Use the dynamic radius here
              fill="#8884d8"
              labelLine={false}
              label={renderCustomizedLabel}
            >
              {holdings.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value: number, name: string) => [`$${value.toFixed(2)}`, name]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PortfolioChart;