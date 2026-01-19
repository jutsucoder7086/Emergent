import { TrendingUp, TrendingDown, Wallet, Activity } from "lucide-react";

export default function SummaryCards({ summary }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const cards = [
    {
      title: "Total Income",
      amount: summary.total_income,
      icon: TrendingUp,
      color: "#10b981",
      bg: "bg-[#10b981]/10",
      testId: "income-card"
    },
    {
      title: "Total Expense",
      amount: summary.total_expense,
      icon: TrendingDown,
      color: "#f43f5e",
      bg: "bg-[#f43f5e]/10",
      testId: "expense-card"
    },
    {
      title: "Net Balance",
      amount: summary.net_balance,
      icon: Wallet,
      color: summary.net_balance >= 0 ? "#10b981" : "#f43f5e",
      bg: summary.net_balance >= 0 ? "bg-[#10b981]/10" : "bg-[#f43f5e]/10",
      testId: "balance-card"
    },
    {
      title: "Transactions",
      amount: summary.transaction_count,
      icon: Activity,
      color: "#a1a1aa",
      bg: "bg-[#27272a]",
      isCount: true,
      testId: "transaction-count-card"
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className="bg-[#18181b] rounded-xl border border-[#27272a] p-6 hover:border-[#10b981]/30 transition-colors"
          data-testid={card.testId}
        >
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              {card.title}
            </p>
            <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}>
              <card.icon className="w-5 h-5" style={{ color: card.color }} />
            </div>
          </div>
          <p
            className="text-3xl font-bold font-mono tracking-tight"
            style={{ color: card.color }}
          >
            {card.isCount ? card.amount : formatCurrency(card.amount)}
          </p>
        </div>
      ))}
    </div>
  );
}