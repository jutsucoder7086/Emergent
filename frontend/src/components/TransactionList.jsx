import { Button } from "@/components/ui/button";
import { Trash2, TrendingUp, TrendingDown, Edit } from "lucide-react";
import { format } from "date-fns";

export default function TransactionList({ transactions, onDelete, onEdit }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6" data-testid="transaction-list">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Recent Transactions</h2>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">
            {transactions.length} Total
          </p>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>No transactions found</p>
          <p className="text-sm mt-2">Add your first transaction to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {transactions.map((trans) => (
            <div
              key={trans.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 rounded-lg bg-muted/30 border border-border hover:border-primary/30 transition-colors gap-3 sm:gap-0"
              data-testid={`transaction-item-${trans.id}`}
            >
              <div className="flex items-center gap-3 sm:gap-4 flex-1">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  trans.type === 'income' ? 'bg-[#10b981]/10' : 'bg-[#f43f5e]/10'
                }`}>
                  {trans.type === 'income' ? (
                    <TrendingUp className="w-5 h-5 text-[#10b981]" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-[#f43f5e]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <h3 className="font-semibold truncate">{trans.category}</h3>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(trans.date), 'MMM dd, yyyy')}
                    </span>
                  </div>
                  {trans.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{trans.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
                <span className={`font-mono font-bold text-base sm:text-lg ${
                  trans.type === 'income' ? 'text-[#10b981]' : 'text-[#f43f5e]'
                }`}>
                  {trans.type === 'income' ? '+' : '-'}{formatCurrency(trans.amount)}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(trans)}
                    className="hover:bg-[#10b981]/10 hover:text-[#10b981] h-8 w-8 sm:h-10 sm:w-10"
                    data-testid={`edit-transaction-${trans.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(trans.id)}
                    className="hover:bg-[#f43f5e]/10 hover:text-[#f43f5e] h-8 w-8 sm:h-10 sm:w-10"
                    data-testid={`delete-transaction-${trans.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}