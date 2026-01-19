import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function MonthlyBarChart({ transactions, selectedMonth, selectedYear }) {
  // Group transactions by day
  const dailyData = {};
  
  transactions.forEach(trans => {
    const day = new Date(trans.date).getDate();
    if (!dailyData[day]) {
      dailyData[day] = { day, income: 0, expense: 0 };
    }
    if (trans.type === 'income') {
      dailyData[day].income += trans.amount;
    } else {
      dailyData[day].expense += trans.amount;
    }
  });

  const chartData = Object.values(dailyData).sort((a, b) => a.day - b.day);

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
          <p className="text-sm font-semibold mb-2">Day {label}</p>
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
    <div className="bg-[#18181b] rounded-xl border border-[#27272a] p-6" data-testid="monthly-bar-chart">
      <div className="mb-4">
        <h2 className="text-2xl font-bold tracking-tight">Daily Overview</h2>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">
          Income vs Expense
        </p>
      </div>

      {chartData.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          No data for selected period
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="day"
              stroke="#a1a1aa"
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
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
            <Bar dataKey="income" fill="#10b981" radius={[8, 8, 0, 0]} />
            <Bar dataKey="expense" fill="#f43f5e" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}