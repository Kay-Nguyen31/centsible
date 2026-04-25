export interface Transaction {
  id: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
  note: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: "fixed" | "variable" | "income";
}

export interface Budget {
  id: string;
  categoryId: string;
  amount: number;
  month: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  income: number;
  financialGoal: number;
}

export const categories: Category[] = [
  { id: "1", name: "Salary", icon: "briefcase", color: "#22c55e", type: "income" },
  { id: "2", name: "Bonus", icon: "gift", color: "#10b981", type: "income" },
  { id: "3", name: "Food", icon: "utensils", color: "#f97316", type: "variable" },
  { id: "4", name: "Shopping", icon: "shopping-bag", color: "#ec4899", type: "variable" },
  { id: "5", name: "Rent", icon: "home", color: "#8b5cf6", type: "fixed" },
  { id: "6", name: "Utilities", icon: "zap", color: "#eab308", type: "fixed" },
  { id: "7", name: "Transport", icon: "car", color: "#3b82f6", type: "variable" },
  { id: "8", name: "Entertainment", icon: "gamepad-2", color: "#ef4444", type: "variable" },
  { id: "9", name: "Healthcare", icon: "heart-pulse", color: "#14b8a6", type: "fixed" },
  { id: "10", name: "Education", icon: "graduation-cap", color: "#6366f1", type: "variable" },
];

export const transactions: Transaction[] = [
  { id: "1", amount: 15000000, type: "income", category: "1", date: "2026-04-01", note: "April Salary" },
  { id: "2", amount: 2500000, type: "income", category: "2", date: "2026-04-05", note: "Project Bonus" },
  { id: "3", amount: 350000, type: "expense", category: "3", date: "2026-04-02", note: "Grocery Store" },
  { id: "4", amount: 150000, type: "expense", category: "7", date: "2026-04-02", note: "Gas" },
  { id: "5", amount: 4500000, type: "expense", category: "5", date: "2026-04-01", note: "April Rent" },
  { id: "6", amount: 280000, type: "expense", category: "6", date: "2026-04-10", note: "Electricity Bill" },
  { id: "7", amount: 520000, type: "expense", category: "8", date: "2026-04-06", note: "Netflix + Spotify" },
  { id: "8", amount: 89000, type: "expense", category: "3", date: "2026-04-07", note: "Coffee" },
  { id: "9", amount: 450000, type: "expense", category: "4", date: "2026-04-08", note: "Clothes" },
  { id: "10", amount: 1200000, type: "expense", category: "9", date: "2026-04-12", note: "Health Checkup" },
  { id: "11", amount: 200000, type: "expense", category: "10", date: "2026-04-11", note: "Books" },
  { id: "12", amount: 180000, type: "expense", category: "3", date: "2026-04-13", note: "Fast Food" },
  { id: "13", amount: 1500000, type: "income", category: "1", date: "2026-03-01", note: "March Salary" },
  { id: "14", amount: 4200000, type: "expense", category: "5", date: "2026-03-01", note: "March Rent" },
  { id: "15", amount: 380000, type: "expense", category: "3", date: "2026-03-05", note: "Grocery Store" },
  { id: "16", amount: 150000, type: "expense", category: "7", date: "2026-03-03", note: "Gas" },
  { id: "17", amount: 650000, type: "expense", category: "4", date: "2026-03-15", note: "Shoes" },
  { id: "18", amount: 95000, type: "expense", category: "3", date: "2026-03-18", note: "Bubble Tea" },
];

export const user: User = {
  id: "1",
  name: "John Doe",
  email: "johndoe@email.com",
  income: 17500000,
  financialGoal: 500000000,
};

export const budgets: Budget[] = [
  { id: "1", categoryId: "3", amount: 3000000, month: "2026-04" },
  { id: "2", categoryId: "4", amount: 2000000, month: "2026-04" },
  { id: "3", categoryId: "5", amount: 5000000, month: "2026-04" },
  { id: "4", categoryId: "7", amount: 1000000, month: "2026-04" },
  { id: "5", categoryId: "8", amount: 800000, month: "2026-04" },
];