import { useState, useEffect } from "react";
import { apiFetch } from "~/lib/api";
import { Search, ChevronDown, ChevronUp, Coffee, ShoppingBag, Home, Zap, Car, Gamepad2, HeartPulse, GraduationCap, Briefcase, Gift, DollarSign, Trash2, Edit, Loader2, Calendar } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Header, PageContainer, FAB } from "~/components/AppShell";
import { formatCurrency, formatDate, cn } from "~/lib/utils";
import { useAppContext } from "~/lib/AppContext";

const iconMap: Record<string, React.ElementType> = {
  briefcase: Briefcase, utensils: Coffee, "shopping-bag": ShoppingBag,
  home: Home, zap: Zap, car: Car, "gamepad-2": Gamepad2,
  "heart-pulse": HeartPulse, "graduation-cap": GraduationCap, gift: Gift,
};

function formatNumberInput(value: string): string {
  const numbers = value.replace(/[^\d]/g, "");
  if (!numbers) return "";
  return new Intl.NumberFormat("vi-VN").format(parseInt(numbers));
}

export default function Transactions() {
  const { theme, t, language } = useAppContext();
  const isDark = theme === "dark";
  
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [transactions, setTransactions] = useState<Array<{
    _id: string;
    amount: number;
    type: "income" | "expense";
    category: { _id: string; name: string; icon: string; color: string };
    date: string;
    note: string;
  }>>([]);
  const [categories, setCategories] = useState<Array<{ _id: string; name: string; icon: string; color: string; type: string }>>([]);
  
  const [formAmount, setFormAmount] = useState("");
  const [formType, setFormType] = useState<"expense" | "income">("expense");
  const [formCategory, setFormCategory] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formNote, setFormNote] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

  function buildQueryParams() {
    const params = new URLSearchParams();
    if (startDate && endDate) {
      params.set("startDate", startDate);
      params.set("endDate", endDate);
    } else if (startDate) {
      params.set("startDate", startDate);
    } else if (endDate) {
      params.set("endDate", endDate);
    } else if (currentMonth) {
      params.set("month", currentMonth);
    }
    return params.toString();
  }

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        const query = buildQueryParams();
        const [txRes, catRes] = await Promise.all([
          apiFetch(`/api/transactions?${query}`),
          apiFetch("/api/categories"),
        ]);
        const txData = await txRes.json();
        const catData = await catRes.json();
        if (txData.transactions) setTransactions(txData.transactions);
        if (catData.categories) setCategories(catData.categories);
      } catch (err) {
        console.error("Failed to fetch data:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [startDate, endDate]);

  const filteredTransactions = transactions
    .filter((t) => (filterType === "all" || t.type === filterType) && (!search || t.note?.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const groupedByDate = filteredTransactions.reduce((groups, t) => {
    const date = t.date;
    if (!groups[date]) groups[date] = [];
    groups[date].push(t);
    return groups;
  }, {} as Record<string, typeof transactions>);

  const filteredCategories = categories.filter((c) => 
    formType === "income" ? c.type === "income" : c.type === "variable" || c.type === "fixed"
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formAmount || !formCategory || !formDate) return;
    
    setFormSubmitting(true);
    try {
      const rawAmount = Number(formAmount.replace(/\./g, ""));
      console.log("Submitting:", { amount: rawAmount, type: formType, category: formCategory, date: formDate, note: formNote });
      
      const res = await apiFetch("/api/transactions", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({
          id: editingId,
          amount: rawAmount,
          type: formType,
          category: formCategory,
          date: formDate,
          note: formNote,
        }),
      });
      
      const data = await res.json();
      console.log("Response:", res.status, data);
      
      if (data.transaction) {
        if (editingId) {
          setTransactions(transactions.map((t) => t._id === editingId ? data.transaction : t));
        } else {
          setTransactions([data.transaction, ...transactions]);
        }
        resetForm();
      } else if (data.error) {
        console.error("Error:", data.error);
      }
    } catch (err) {
      console.error("Failed to save transaction:", err);
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch("/api/transactions", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      setTransactions(transactions.filter((t) => t._id !== id));
      setExpanded(null);
    } catch (err) {
      console.error("Failed to delete transaction:", err);
    }
  }

  function openEditModal(tx: typeof transactions[0]) {
    setEditingId(tx._id);
    setFormAmount(tx.amount.toString());
    setFormType(tx.type);
    setFormCategory(tx.category._id);
    setFormDate(tx.date);
    setFormNote(tx.note || "");
    setShowAddModal(true);
  }

  function resetForm() {
    setShowAddModal(false);
    setEditingId(null);
    setFormAmount("");
    setFormType("expense");
    setFormCategory("");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormNote("");
  }

  if (isLoading) {
    return (
      <>
<Header title={t('Transactions')} subtitle={t('Manage your finances')} />
        <PageContainer>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
          </div>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Header title={t('Transactions')} subtitle={t('Manage your finances')} />
      <PageContainer>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input type="text" placeholder={t('Search...')} value={search} onChange={(e) => setSearch(e.target.value)} className={cn("w-full h-12 pl-12 pr-4 rounded-2xl border transition-colors", isDark ? "bg-slate-800 border-slate-700 text-white" : "bg-white border-slate-200 text-slate-900")} />
          </div>
          <div className="flex gap-2">
            {(["all", "income", "expense"] as const).map((type) => (
              <button key={type} onClick={() => setFilterType(type)} className={cn("flex-shrink-0 h-10 px-5 rounded-full font-medium text-sm transition-colors", filterType === type ? "bg-emerald-500 text-white" : isDark ? "bg-slate-800 text-slate-300 border border-slate-700" : "bg-white text-slate-600 border border-slate-200")}>
                {type === "all" ? t('All') : type === "income" ? t('Income') : t('Expense')}
              </button>
            ))}
            <button onClick={() => setShowDateFilter(!showDateFilter)} className={cn("flex-shrink-0 h-10 px-4 rounded-full font-medium text-sm transition-colors border", isDark ? "bg-slate-800 text-slate-300 border-slate-700" : "bg-white text-slate-600 border-slate-200")}>
              <Calendar className="h-4 w-4 inline mr-1" />
              {startDate || endDate ? t('Filtered') : t('Date')}
            </button>
          </div>
          {showDateFilter && (
            <div className={cn("flex gap-2 p-3 rounded-2xl border", isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200")}>
              <div className="flex-1">
                <label className={cn("text-xs block mb-1", isDark ? "text-slate-400" : "text-slate-500")}>{t('From')}</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={cn("w-full h-10 px-3 rounded-xl text-sm", isDark ? "bg-slate-700 text-white" : "bg-slate-50 text-slate-900")} />
              </div>
              <div className="flex-1">
                <label className={cn("text-xs block mb-1", isDark ? "text-slate-400" : "text-slate-500")}>{t('To')}</label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={cn("w-full h-10 px-3 rounded-xl text-sm", isDark ? "bg-slate-700 text-white" : "bg-slate-50 text-slate-900")} />
              </div>
              <div className="flex items-end">
                <button onClick={() => { setStartDate(""); setEndDate(""); setShowDateFilter(false); }} className={cn("h-10 px-3 rounded-xl text-sm", isDark ? "text-slate-400" : "text-slate-500")}>{t('Clear')}</button>
              </div>
            </div>
          )}
          <div className="space-y-1">
            {Object.keys(groupedByDate).length === 0 ? (
              <p className={cn("text-center py-8", isDark ? "text-slate-500" : "text-slate-400")}>{t('No transactions yet')}</p>
            ) : (
              Object.entries(groupedByDate).map(([date, txs]) => (
                <div key={date}>
                  <div className="flex items-center justify-between py-2"><span className={cn("font-semibold", isDark ? "text-slate-400" : "text-slate-700")}>{formatDate(date)}</span></div>
                  <div className="space-y-2">
                    {txs.map((item) => {
                      const cat = item.category;
                      const Icon = iconMap[cat?.icon || "coffee"] || DollarSign;
                      const isExpanded = expanded === item._id;
                      return (
                        <div key={item._id}>
                          <button onClick={() => setExpanded(isExpanded ? null : item._id)} className={cn("w-full rounded-2xl p-4 border text-left flex items-center gap-3 transition-colors", isDark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100")}>
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ backgroundColor: `${cat?.color}20` }}>
                              <Icon className="h-6 w-6" style={{ color: cat?.color }} />
                            </div>
                            <div className="flex-1">
                              <p className={cn("font-semibold", isDark ? "text-slate-200" : "text-slate-900")}>{item.note || t('Untitled')}</p>
                              <p className={cn("text-sm", isDark ? "text-slate-400" : "text-slate-500")}>{cat?.name}</p>
                            </div>
                            <div className="text-right">
                              <p className={cn("font-bold text-lg", item.type === "income" ? "text-emerald-600" : "text-red-600", isDark && (item.type === "income" ? "text-emerald-400" : "text-red-400"))}>{item.type === "income" ? "+" : ""}{formatCurrency(item.type === "expense" ? -item.amount : item.amount, language)}</p>
                            </div>
                          </button>
                          {isExpanded && (
                            <div className="flex gap-2 mt-2">
                              <Button variant="outline" size="sm" className={cn("flex-1 h-10 rounded-xl", isDark ? "border-slate-700 text-slate-300" : "")} onClick={() => openEditModal(item)}><Edit className="h-4 w-4" /> {t('Edit')}</Button>
                              <Button variant="outline" size="sm" className={cn("flex-1 h-10 rounded-xl text-red-600 border-red-200")} onClick={() => handleDelete(item._id)}><Trash2 className="h-4 w-4" /> {t('Delete')}</Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </PageContainer>
      <FAB onClick={() => { resetForm(); setShowAddModal(true); }} />
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50" onClick={resetForm}>
          <div className={cn("w-full max-w-md rounded-t-[32px] p-6 pb-8 transition-colors", isDark ? "bg-slate-800" : "bg-white")} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className={cn("text-xl font-bold", isDark ? "text-white" : "text-slate-900")}>{editingId ? t('Edit Transaction') : t('Add Transaction')}</h2>
              <button onClick={resetForm} className="h-8 w-8 flex items-center justify-center rounded-full bg-slate-100">✕</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit(e); }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setFormType("expense")} className={cn("h-14 rounded-2xl font-semibold transition-colors", formType === "expense" ? "bg-red-500 text-white" : "bg-red-50 text-red-600 border border-red-200")}>{t('Expense')}</button>
                <button type="button" onClick={() => setFormType("income")} className={cn("h-14 rounded-2xl font-semibold transition-colors", formType === "income" ? "bg-emerald-500 text-white" : "bg-emerald-50 text-emerald-600 border border-emerald-200")}>{t('Income')}</button>
              </div>
              <input type="text" placeholder="0" value={formAmount} onChange={(e) => setFormAmount(formatNumberInput(e.target.value))} className={cn("w-full h-14 px-4 rounded-2xl text-2xl font-bold", isDark ? "bg-slate-700 text-white" : "bg-slate-50 text-slate-900")} required />
              <select value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={cn("w-full h-14 px-4 rounded-2xl", isDark ? "bg-slate-700 text-white" : "bg-slate-50 text-slate-900")} required>
                <option value="">{t('Select category')}</option>
                {filteredCategories.map((cat) => (
                  <option key={cat._id} value={cat._id}>{cat.name}</option>
                ))}
              </select>
              <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className={cn("w-full h-14 px-4 rounded-2xl", isDark ? "bg-slate-700 text-white" : "bg-slate-50 text-slate-900")} required />
              <input type="text" placeholder={t('Note...')} value={formNote} onChange={(e) => setFormNote(e.target.value)} className={cn("w-full h-14 px-4 rounded-2xl", isDark ? "bg-slate-700 text-white placeholder:text-slate-400" : "bg-slate-50 text-slate-900 placeholder:text-slate-400")} />
              <Button type="submit" className="w-full h-14 mt-6 rounded-2xl text-lg font-semibold bg-slate-900" disabled={formSubmitting}>
                {formSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : editingId ? t('Update Transaction') : t('Save Transaction')}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}