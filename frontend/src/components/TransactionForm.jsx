import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const createAxiosInstance = () => {
  const token = localStorage.getItem("token");
  return axios.create({
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const CATEGORIES = {
  income: ["Salary", "Freelance", "Investment", "Business", "Gift", "Other"],
  expense: ["Food", "Transport", "Bills", "Shopping", "Entertainment", "Healthcare", "Education", "Other"],
};

export default function TransactionForm({ open, onClose, onSuccess, transaction = null }) {
  const [formData, setFormData] = useState({
    type: "expense",
    amount: "",
    category: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update form when transaction prop changes
  useEffect(() => {
    if (transaction) {
      setFormData({
        type: transaction.type,
        amount: transaction.amount.toString(),
        category: transaction.category,
        description: transaction.description || "",
        date: transaction.date,
      });
    } else {
      setFormData({
        type: "expense",
        amount: "",
        category: "",
        description: "",
        date: new Date().toISOString().split("T")[0],
      });
    }
  }, [transaction, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.amount || !formData.category) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const api = createAxiosInstance();
      const payload = {
        ...formData,
        amount: parseFloat(formData.amount),
      };

      if (transaction) {
        // Update existing transaction
        await api.put(`${API}/transactions/${transaction.id}`, payload);
      } else {
        // Create new transaction
        await api.post(`${API}/transactions`, payload);
      }
      
      setFormData({
        type: "expense",
        amount: "",
        category: "",
        description: "",
        date: new Date().toISOString().split("T")[0],
      });
      
      onSuccess();
    } catch (error) {
      console.error("Error saving transaction:", error);
      toast.error("Failed to save transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#18181b] border-[#27272a] text-[#fafafa] max-h-[90vh] overflow-y-auto scrollbar-hide" data-testid="transaction-form-dialog">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold tracking-tight">
            {transaction ? "Edit Transaction" : "Add Transaction"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {transaction 
              ? "Update your transaction details below."
              : "Add a new income or expense transaction to track your finances."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="type" className="text-sm text-muted-foreground uppercase tracking-wider">
              Type
            </Label>
            <Select
              value={formData.type}
              onValueChange={(value) => setFormData({ ...formData, type: value, category: "" })}
            >
              <SelectTrigger className="bg-[#27272a]/50 border-white/10" data-testid="type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#18181b] border-[#27272a]">
                <SelectItem value="income" data-testid="type-income">Income</SelectItem>
                <SelectItem value="expense" data-testid="type-expense">Expense</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-sm text-muted-foreground uppercase tracking-wider">
              Amount (₹)
            </Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50"
              placeholder="0.00"
              data-testid="amount-input"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category" className="text-sm text-muted-foreground uppercase tracking-wider">
              Category
            </Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger className="bg-[#27272a]/50 border-white/10" data-testid="category-select">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-[#18181b] border-[#27272a]">
                {CATEGORIES[formData.type].map((cat) => (
                  <SelectItem key={cat} value={cat} data-testid={`category-${cat.toLowerCase()}`}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date" className="text-sm text-muted-foreground uppercase tracking-wider">
              Date
            </Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50"
              data-testid="date-input"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm text-muted-foreground uppercase tracking-wider">
              Description (Optional)
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="bg-[#27272a]/50 border-white/10 focus:border-[#10b981] focus:ring-1 focus:ring-[#10b981]/50 resize-none"
              placeholder="Add a note..."
              rows={3}
              data-testid="description-input"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/10 hover:bg-white/5"
              data-testid="cancel-button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-[#10b981] hover:bg-[#059669] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all"
              data-testid="submit-button"
            >
              {isSubmitting ? "Saving..." : transaction ? "Update Transaction" : "Add Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}