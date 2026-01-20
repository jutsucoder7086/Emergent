import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, Download, Wallet, LogOut, FileText, FileSpreadsheet, FileDown, UserCircle, Sun, Moon } from "lucide-react";
import TransactionForm from "@/components/TransactionForm";
import TransactionList from "@/components/TransactionList";
import SummaryCards from "@/components/SummaryCards";
import CategoryPieChart from "@/components/CategoryPieChart";
import MonthlyBarChart from "@/components/MonthlyBarChart";
import TrendLineChart from "@/components/TrendLineChart";
import ProfileModal from "@/components/ProfileModal";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance with auth header
const createAxiosInstance = () => {
  const token = localStorage.getItem("token");
  return axios.create({
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [user, setUser] = useState(null);
  const [userGender, setUserGender] = useState("male");
  const [userProfilePicture, setUserProfilePicture] = useState(null);
  const [fullProfileData, setFullProfileData] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
    
    // Fetch user gender and profile picture
    fetchUserProfile();
    
    const now = new Date();
    setSelectedMonth((now.getMonth() + 1).toString());
    setSelectedYear(now.getFullYear().toString());
  }, []);

  const fetchUserProfile = async () => {
    try {
      const api = createAxiosInstance();
      const response = await api.get(`${API}/auth/me`);
      setUserGender(response.data.gender || "male");
      setUserProfilePicture(response.data.profile_picture || null);
      setFullProfileData(response.data);
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  useEffect(() => {
    if (selectedMonth && selectedYear) {
      fetchData();
    }
  }, [selectedMonth, selectedYear]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const api = createAxiosInstance();
      const [transRes, summaryRes, categoryRes] = await Promise.all([
        api.get(`${API}/transactions`, {
          params: { month: selectedMonth, year: selectedYear },
        }),
        api.get(`${API}/summary`, {
          params: { month: selectedMonth, year: selectedYear },
        }),
        api.get(`${API}/category-breakdown`, {
          params: { month: selectedMonth, year: selectedYear },
        }),
      ]);

      setTransactions(transRes.data);
      setSummary(summaryRes.data);
      setCategoryBreakdown(categoryRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        handleLogout();
      } else {
        toast.error("Failed to load data");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const handleProfileUpdate = () => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchUserProfile();
  };

  const handleTransactionAdded = () => {
    fetchData();
    setIsFormOpen(false);
    setEditingTransaction(null);
    toast.success(editingTransaction ? "Transaction updated successfully!" : "Transaction added successfully!");
  };

  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setIsFormOpen(true);
  };

  const handleDeleteTransaction = async (id) => {
    try {
      const api = createAxiosInstance();
      await api.delete(`${API}/transactions/${id}`);
      toast.success("Transaction deleted");
      fetchData();
    } catch (error) {
      console.error("Error deleting transaction:", error);
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        handleLogout();
      } else {
        toast.error("Failed to delete transaction");
      }
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingTransaction(null);
  };

  const handleExport = async (format) => {
    try {
      const api = createAxiosInstance();
      const endpoint = format === 'csv' ? 'export-csv' : format === 'excel' ? 'export-excel' : 'export-pdf';
      const extension = format === 'csv' ? 'csv' : format === 'excel' ? 'xlsx' : 'pdf';
      
      const response = await api.get(`${API}/${endpoint}`, {
        params: { month: selectedMonth, year: selectedYear },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `transactions_${selectedYear}_${selectedMonth}.${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`${format.toUpperCase()} exported successfully!`);
    } catch (error) {
      console.error("Error exporting:", error);
      if (error.response?.status === 401) {
        toast.error("Session expired. Please login again.");
        handleLogout();
      } else {
        toast.error(`Failed to export ${format.toUpperCase()}`);
      }
    }
  };

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const PROFILE_IMAGES = {
    male: "https://images.unsplash.com/photo-1736939615657-590b2dce72cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxhbmltZSUyMG1hbGUlMjBwcm9maWxlJTIwcGljdHVyZSUyMHByb2Zlc3Npb25hbHxlbnwwfHx8fDE3Njg4MjkzNTZ8MA&ixlib=rb-4.1.0&q=85",
    female: "https://images.unsplash.com/photo-1726643939988-22f4e42c4f1f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDJ8MHwxfHNlYXJjaHwxfHxhbmltZSUyMGZlbWFsZSUyMHByb2ZpbGUlMjBwaWN0dXJlJTIwcHJvZmVzc2lvbmFsfGVufDB8fHx8MTc2ODgyOTM2M3ww&ixlib=rb-4.1.0&q=85",
    other: "https://images.unsplash.com/photo-1736939615657-590b2dce72cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxhbmltZSUyMG1hbGUlMjBwcm9maWxlJTIwcGljdHVyZSUyMHByb2Zlc3Npb25hbHxlbnwwfHx8fDE3Njg4MjkzNTZ8MA&ixlib=rb-4.1.0&q=85"
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-xl border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          {/* Mobile Layout */}
          <div className="flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">Finance Tracker</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setIsFormOpen(true)}
                size="icon"
                className="bg-[#10b981] hover:bg-[#059669] text-white"
                data-testid="add-transaction-button-mobile"
              >
                <Plus className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="hover:bg-accent"
              >
                {theme === "dark" ? (
                  <Sun className="w-5 h-5 text-yellow-500" />
                ) : (
                  <Moon className="w-5 h-5 text-blue-500" />
                )}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hover:bg-accent relative"
                  >
                    <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#10b981]">
                      <img
                        src={userProfilePicture || PROFILE_IMAGES[userGender]}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-popover border-border text-foreground" align="end">
                  <DropdownMenuItem 
                    onClick={() => setIsProfileOpen(true)}
                    className="hover:bg-accent cursor-pointer text-foreground"
                  >
                    <UserCircle className="w-4 h-4 mr-2" />
                    My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={handleLogout}
                    className="hover:bg-[#f43f5e]/10 hover:text-[#f43f5e] cursor-pointer text-foreground"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Desktop Layout */}
          <div className="hidden lg:flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Finance Tracker</h1>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">
                  {user?.name || "Personal Dashboard"}
                </p>
              </div>
            </div>
          <div className="hidden lg:flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="border-border hover:bg-accent"
                  data-testid="export-button"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-popover border-border">
                <DropdownMenuItem 
                  onClick={() => handleExport('csv')}
                  className="hover:bg-accent cursor-pointer"
                  data-testid="export-csv"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleExport('excel')}
                  className="hover:bg-accent cursor-pointer"
                  data-testid="export-excel"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleExport('pdf')}
                  className="hover:bg-accent cursor-pointer"
                  data-testid="export-pdf"
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  Export as PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              onClick={() => setIsFormOpen(true)}
              className="bg-[#10b981] hover:bg-[#059669] text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all"
              data-testid="add-transaction-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Transaction
            </Button>
            
            {/* Theme Toggle Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="hover:bg-accent"
              data-testid="theme-toggle-button"
            >
              {theme === "dark" ? (
                <Sun className="w-5 h-5 text-yellow-500" />
              ) : (
                <Moon className="w-5 h-5 text-blue-500" />
              )}
            </Button>
            
            {/* Profile Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-accent relative"
                  data-testid="profile-menu-button"
                >
                  <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#10b981]">
                    <img
                      src={userProfilePicture || PROFILE_IMAGES[userGender]}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-popover border-border text-foreground" align="end">
                <DropdownMenuItem 
                  onClick={() => setIsProfileOpen(true)}
                  className="hover:bg-accent cursor-pointer text-foreground"
                  data-testid="my-profile-menu-item"
                >
                  <UserCircle className="w-4 h-4 mr-2" />
                  My Profile
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={handleLogout}
                  className="hover:bg-[#f43f5e]/10 hover:text-[#f43f5e] cursor-pointer text-foreground"
                  data-testid="logout-menu-item"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        {/* Month/Year Selector */}
        <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="flex-1 sm:flex-none">
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">Month</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full sm:w-auto bg-card border border-border rounded-md px-4 py-2 text-sm text-foreground focus:border-primary focus:ring-1 focus:ring-primary/50 outline-none"
              data-testid="month-selector"
            >
              {months.map((month, idx) => (
                <option key={idx} value={(idx + 1).toString()}>
                  {month}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 sm:flex-none">
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full sm:w-auto bg-card border border-border rounded-md px-4 py-2 text-sm text-foreground focus:border-primary focus:ring-1 focus:ring-primary/50 outline-none"
              data-testid="year-selector"
            >
              {[2024, 2025, 2026].map((year) => (
                <option key={year} value={year.toString()}>
                  {year}
                </option>
              ))}
            </select>
          </div>
          
          {/* Mobile Export Button */}
          <div className="lg:hidden sm:ml-auto">
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block opacity-0">Export</label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto border-border hover:bg-accent"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-popover border-border">
                <DropdownMenuItem 
                  onClick={() => handleExport('csv')}
                  className="hover:bg-accent cursor-pointer"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Export as CSV
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleExport('excel')}
                  className="hover:bg-accent cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleExport('pdf')}
                  className="hover:bg-accent cursor-pointer"
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  Export as PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-muted-foreground">Loading...</div>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            {summary && <SummaryCards summary={summary} />}

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 mt-4 sm:mt-6">
              {/* Monthly Bar Chart */}
              <div className="lg:col-span-8">
                <MonthlyBarChart transactions={transactions} selectedMonth={selectedMonth} selectedYear={selectedYear} />
              </div>

              {/* Category Pie Chart */}
              <div className="lg:col-span-4">
                <CategoryPieChart categoryBreakdown={categoryBreakdown} />
              </div>

              {/* Trend Line Chart */}
              <div className="lg:col-span-12">
                <TrendLineChart transactions={transactions} selectedYear={selectedYear} />
              </div>

              {/* Transaction List */}
              <div className="lg:col-span-12">
                <TransactionList transactions={transactions} onDelete={handleDeleteTransaction} onEdit={handleEditTransaction} />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Transaction Form Dialog */}
      <TransactionForm
        open={isFormOpen}
        onClose={handleCloseForm}
        onSuccess={handleTransactionAdded}
        transaction={editingTransaction}
      />

      {/* Profile Modal */}
      <ProfileModal
        open={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onProfileUpdate={handleProfileUpdate}
        initialProfileData={fullProfileData}
      />
    </div>
  );
}