import { useState, useEffect } from "react";
import { Link } from "react-router";
import { apiFetch } from "~/lib/api";
import { 
  Wallet, Plus, Minus, ArrowUpRight, ArrowDownRight,
  Coffee, ShoppingBag, Zap, Car, Gamepad2, HeartPulse, GraduationCap, Briefcase, Gift, Loader2, Home, Users
} from "lucide-react";
import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Header, PageContainer } from "~/components/AppShell";
import { formatCurrency, formatDate } from "~/lib/utils";
import { cn } from "~/lib/utils";
import { useAppContext } from "~/lib/AppContext";

const iconMap: Record<string, React.ElementType> = {
  briefcase: Briefcase, utensils: Coffee, "shopping-bag": ShoppingBag,
  home: Home, zap: Zap, car: Car, "gamepad-2": Gamepad2,
  "heart-pulse": HeartPulse, "graduation-cap": GraduationCap, gift: Gift,
};

const monthNamesVi = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];
const monthNamesEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getIcon(iconName: string) {
  return iconMap[iconName] || Coffee;
}

export default function Dashboard() {
  const { t, theme, language } = useAppContext();
  const isDark = theme === "dark";
  
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const lastMonth = today.getMonth() === 1 
    ? `${today.getFullYear() - 1}-12`
    : `${today.getFullYear()}-${String(today.getMonth()).padStart(2, "0")}`;
  
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<{ name: string; income: number; financialGoal: number } | null>(null);
  const [transactions, setTransactions] = useState<Array<{
    id: string;
    amount: number;
    type: "income" | "expense";
    category: { name: string; icon: string; color: string };
    date: string;
    note: string;
  }>>([]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(today.getFullYear(), today.getMonth(), 1);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return d.toISOString().split("T")[0];
  });
  const [trendData, setTrendData] = useState<Array<{ name: string; income: number; expense: number }>>([]);
  
  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        const query = `startDate=${startDate}&endDate=${endDate}`;
        const [userRes, txRes, txRes1, txRes2] = await Promise.all([
          apiFetch("/api/user"),
          apiFetch(`/api/transactions?${query}`),
          apiFetch(`/api/transactions?month=${currentMonth}`),
          apiFetch(`/api/transactions?month=${lastMonth}`),
        ]);

        const userData = await userRes.json();
        const txData = await txRes.json();
        const txData1 = await txRes1.json();
        const txData2 = await txRes2.json();

        if (userData.user) setUser(userData.user);
        if (txData.transactions) setTransactions(txData.transactions);
        
        const monthNames = language === "vi" ? monthNamesVi : monthNamesEn;
        const getMonthName = (m: string) => monthNames[parseInt(m.slice(-2)) - 1];
        
        setTrendData([
          { name: getMonthName(lastMonth), income: txData2.transactions?.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + t.amount, 0) || 0, expense: txData2.transactions?.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + t.amount, 0) || 0 },
          { name: getMonthName(currentMonth), income: txData1.transactions?.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + t.amount, 0) || 0, expense: txData1.transactions?.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + t.amount, 0) || 0 },
        ]);
      } catch (err) {
        console.error("Failed to fetch data:", err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [startDate, endDate, currentMonth, lastMonth, language]);

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const categoryMap = new Map<string, { name: string; color: string; icon: string }>();
  transactions.forEach((t) => {
    if (t.category && !categoryMap.has(t.category.name)) {
      categoryMap.set(t.category.name, t.category);
    }
  });

  const categoryData = Array.from(categoryMap.values()).map((cat) => {
    const val = transactions
      .filter((t) => t.type === "expense" && t.category?.name === cat.name)
      .reduce((s, t) => s + t.amount, 0);
    return { name: cat.name, value: val, color: cat.color };
  }).filter((c) => c.value > 0);
    
  const topExpenses = [...transactions]
    .filter((t) => t.type === "expense")
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4);

  if (isLoading) {
    return (
      <>
        <Header title={t('Loading...')} subtitle={formatDate(today)} />
        <PageContainer>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          </div>
        </PageContainer>
      </>
    );
  }

  const displayName = user?.name?.split(" ")[0] || t('User');

  return (
    <>
      <Header title={`Hey, ${displayName} 👋`} subtitle={formatDate(today)} />
      <PageContainer>
        <div className="space-y-4">
          <div className="flex gap-2">
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
              className={cn(
                "flex-1 h-12 px-3 rounded-2xl", 
                isDark ? "bg-slate-800 text-white" : "bg-white text-slate-900"
              )} 
            />
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)} 
              className={cn(
                "flex-1 h-12 px-3 rounded-2xl", 
                isDark ? "bg-slate-800 text-white" : "bg-white text-slate-900"
              )} 
            />
          </div>
          
          <div className="bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 rounded-[24px] p-5 text-white shadow-xl">
            <p className="text-emerald-100 text-sm font-medium">{t('Available Balance')}</p>
            <p className="mt-1 text-3xl font-bold">{formatCurrency(balance, language)}</p>
            <div className="mt-4 flex gap-3">
              <div className="flex-1 bg-white/20 rounded-2xl p-3">
                <div className="flex items-center gap-2"><ArrowUpRight className="h-4 w-4" /><span className="text-sm">{t('Income')}</span></div>
                <p className="mt-1 font-semibold">{formatCurrency(totalIncome, language)}</p>
              </div>
              <div className="flex-1 bg-white/20 rounded-2xl p-3">
                <div className="flex items-center gap-2"><ArrowDownRight className="h-4 w-4" /><span className="text-sm">{t('Expense')}</span></div>
                <p className="mt-1 font-semibold">{formatCurrency(totalExpense, language)}</p>
              </div>
            </div>
          </div>

          <Link to="/group-chat" className={cn("block rounded-[24px] p-5 border transition-all hover:scale-[1.02] active:scale-[0.98] relative overflow-hidden group", isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100")}>
            <div className="absolute top-0 right-0 p-4 opacity-10 transition-transform group-hover:scale-110 group-hover:rotate-12">
              <Users className="h-16 w-16" />
            </div>
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center", isDark ? "bg-emerald-500/20 text-emerald-400" : "bg-emerald-50 text-emerald-600")}>
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <p className={cn("font-semibold", isDark ? "text-white" : "text-slate-900")}>{t('Group Chat')}</p>
                  <p className={cn("text-sm", isDark ? "text-slate-400" : "text-slate-500")}>{t('Chat with AI about your finances')}</p>
                </div>
              </div>
            </div>
          </Link>

          <div className={cn("rounded-[24px] p-5 border", isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100")}>
            <p className={cn("font-semibold mb-4", isDark ? "text-white" : "text-slate-900")}>{t('Spending by Category')}</p>
            {categoryData.length === 0 ? (
              <p className={cn("text-center py-8", isDark ? "text-slate-500" : "text-slate-400")}>{t('No expenses this month')}</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.name} fill={entry.color || "#8884d8"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value, language)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {trendData.length > 0 && (
            <div className={cn("rounded-[24px] p-5 border", isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100")}>
              <p className={cn("font-semibold mb-4", isDark ? "text-white" : "text-slate-900")}>{t('Trend')}</p>
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} />
                  <XAxis dataKey="name" stroke={isDark ? "#9ca3af" : "#6b7280"} fontSize={12} />
                  <YAxis stroke={isDark ? "#9ca3af" : "#6b7280"} fontSize={12} />
                  <Tooltip formatter={(value: number) => formatCurrency(value, language)} />
                  <Line type="monotone" dataKey="income" stroke="#22c55e" strokeWidth={2} />
                  <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className={cn("rounded-[24px] p-5 border", isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100")}>
            <p className={cn("font-semibold mb-4", isDark ? "text-white" : "text-slate-900")}>{t('Top Expenses')}</p>
            {topExpenses.length === 0 ? (
              <p className={cn("text-center py-8", isDark ? "text-slate-500" : "text-slate-400")}>{t('No expenses')}</p>
            ) : (
              <div className="space-y-3">
                {topExpenses.map((item) => {
                  const Icon = getIcon(item.category?.icon || "coffee");
                  return (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${item.category?.color}20` }}>
                        <Icon className="h-5 w-5" style={{ color: item.category?.color }} />
                      </div>
                      <div className="flex-1">
                        <p className={cn("font-medium", isDark ? "text-white" : "text-slate-900")}>{item.note || item.category?.name}</p>
                        <p className={cn("text-sm", isDark ? "text-slate-400" : "text-slate-500")}>{item.category?.name}</p>
                      </div>
                      <p className={cn("font-semibold text-red-500")}>-{formatCurrency(item.amount, language)}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </PageContainer>
    </>
  );
}