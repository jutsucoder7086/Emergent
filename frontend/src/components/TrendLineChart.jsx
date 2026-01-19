import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function TrendLineChart({ transactions, selectedYear }) {
  // Group by month
  const monthlyData = {};
  
  transactions.forEach(trans => {
    const month = new Date(trans.date).getMonth() + 1;
    if (!monthlyData[month]) {
      monthlyData[month] = { month, income: 0, expense: 0 };
    }
    if (trans.type === 'income') {
      monthlyData[month].income += trans.amount;
    } else {
      monthlyData[month].expense += trans.amount;
    }
  });

  // Fill in missing months
  const chartData = [];
  for (let i = 1; i <= 12; i++) {
    chartData.push(monthlyData[i] || { month: i, income: 0, expense: 0 });
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#18181b] border border-[#27272a] rounded-lg p-3 shadow-xl">
          <p className="text-sm font-semibold mb-2">{months[label - 1]}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: entry.color }} />
              <span className="text-sm capitalize">{entry.name}:</span>
              <span className="font-mono font-bold" style={{ color: entry.color }}>
                {formatCurrency(entry.value)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-[#18181b] rounded-xl border border-[#27272a] p-6" data-testid="trend-line-chart">
      <div className="mb-4">
        <h2 className="text-2xl font-bold tracking-tight">Yearly Trend</h2>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">
          {selectedYear} Overview
        </p>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="month"
            stroke="#a1a1aa"
            tick={{ fill: '#a1a1aa', fontSize: 12 }}
            tickFormatter={(value) => months[value - 1]}
          />
          <YAxis
            stroke="#a1a1aa"
            tick={{ fill: '#a1a1aa', fontSize: 12 }}
            tickFormatter={(value) => `₹${value}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            formatter={(value) => <span className="text-sm capitalize text-[#fafafa]">{value}</span>}
          />
          <Line
            type="monotone"
            dataKey="income"
            stroke="#10b981"
            strokeWidth={3}
            dot={{ fill: '#10b981', r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="expense"
            stroke="#f43f5e"
            strokeWidth={3}
            dot={{ fill: '#f43f5e', r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}