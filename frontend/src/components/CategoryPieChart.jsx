import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

export default function CategoryPieChart({ categoryBreakdown }) {
  const expenseData = categoryBreakdown
    .filter(item => item.type === 'expense')
    .map(item => ({
      name: item.category,
      value: item.total,
    }));

  const COLORS = [
    '#f43f5e', // Rose
    '#f59e0b', // Amber
    '#8b5cf6', // Violet
    '#3b82f6', // Blue
    '#ec4899', // Pink
    '#14b8a6', // Teal
    '#f97316', // Orange
    '#6366f1', // Indigo
  ];

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#18181b] border border-[#27272a] rounded-lg p-3 shadow-xl">
          <p className="text-sm font-semibold">{payload[0].name}</p>
          <p className="text-lg font-mono font-bold text-[#f43f5e]">
            {formatCurrency(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-[#18181b] rounded-xl border border-[#27272a] p-6 h-full" data-testid="category-pie-chart">
      <div className="mb-4">
        <h2 className="text-2xl font-bold tracking-tight">Expense Breakdown</h2>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">
          By Category
        </p>
      </div>

      {expenseData.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          No expense data
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={expenseData}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {expenseData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value) => <span className="text-sm text-[#fafafa]">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}