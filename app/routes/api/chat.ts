// import { data } from "react-router";
// import dbConnect from "~/lib/db";
// import { User } from "~/models/User";
// import { Transaction } from "~/models/Transaction";
// import { Category } from "~/models/Category";
// import { Budget } from "~/models/Budget";
// import { getAuthedUserId } from "~/lib/auth/requireAuth";

// type ChatHistoryItem = {
//   role: "user" | "ai";
//   content: string;
// };

// const systemPrompt = `You are Centsible, a smart personal finance assistant. Your job is to help users understand their spending and provide financial advice.

// When user asks about their finances, you should use the available tools to get accurate data instead of guessing.

// Use the category filter in search_transactions to find transactions by category name.

// Available tools:
// - get_financial_summary: Get monthly overview (total income, expense, balance)
// - get_category_spending: Get spending breakdown by category  
// - get_budget_status: Check budget usage for each category
// - get_user_info: Get user profile (income, goal)

// Guidelines:
// - Use tools to get real data before answering
// - Format responses clearly with line breaks and structure:
//   * Use emojis for visual appeal (📊, 💰, ✅, ⚠️, 💡)
//   * Use numbering (1., 2., 3.) or bullet points (•) for lists
//   * Use blank lines to separate sections
//   * Keep responses short and easy to scan
// - Warn if spending exceeds budget
// - Use 50/30/20 rule for budget recommendations when asked
// - Language: match the user's language (Vietnamese or English)

// Example format:
// 📊 TÓM TẮT TÀI CHÍNH THÁNG NÀY

// Thu nhập: 15,000,000 ₫
// Chi tiêu: 12,000,000 ₫
// Còn lại: 3,000,000 ₫

// 💡 NHẬN XÉT
// Bạn đang tiết kiệm được 20% thu nhập - rất tốt! Hãy tiếp tục duy trì.`;

// const CURRENCY_SYMBOLS: Record<string, string> = {
//   vi: "₫", en: "$", bg: "лв.", cs: "Kč", da: "kr", de: "€", el: "€", es: "€", et: "€", fi: "€", fr: "€", ga: "€", hr: "€", hu: "Ft", it: "€", lt: "€", lv: "€", mt: "€", nl: "€", pl: "zł", pt: "€", ro: "lei", sk: "€", sl: "€", sv: "kr",
// };

// const CURRENCY_LOCALES: Record<string, string> = {
//   vi: "vi-VN", en: "en-US", bg: "bg-BG", cs: "cs-CZ", da: "da-DK", de: "de-DE", el: "el-GR", es: "es-ES", et: "et-EE", fi: "fi-FI", fr: "fr-FR", ga: "ga-IE", hr: "hr-HR", hu: "hu-HU", it: "it-IT", lt: "lt-LT", lv: "lv-LV", mt: "mt-MT", nl: "nl-NL", pl: "pl-PL", pt: "pt-PT", ro: "ro-RO", sk: "sk-SK", sl: "sl-SI", sv: "sv-SE",
// };

// function formatAmount(amount: number, lang: string): string {
//   const locale = CURRENCY_LOCALES[lang] || "en-US";
//   const symbol = CURRENCY_SYMBOLS[lang] || "$";
//   const decimals = lang === "vi" || lang === "hu" ? 0 : 2;
  
//   if (decimals === 0) {
//     return symbol + new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
//   }
//   return symbol + new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
// }

// function detectLanguage(text: string): "vi" | "en" {
//   const vietnameseChars = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổõộùúủũụưừứửữựỳýỵỷỹ]/i;
//   return vietnameseChars.test(text) ? "vi" : "en";
// }

// async function queryFinancialData(authedUserId: string, toolName: string, args: Record<string, unknown>, lang: string) {
//   await dbConnect();
  
//   const fmt = (amount: number) => formatAmount(amount, lang);
//   const currentMonth = new Date().toISOString().slice(0, 7);

//   if (toolName === "get_financial_summary") {
//     const transactions = await Transaction.find({ userId: authedUserId }).sort({ date: -1 }).limit(50).lean();
//     const monthlyTx = transactions.filter(t => t.date.startsWith(currentMonth));
//     const totalIncome = monthlyTx.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
//     const totalExpense = monthlyTx.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    
//     return {
//       month: currentMonth,
//       totalIncome: fmt(totalIncome),
//       totalExpense: fmt(totalExpense),
//       balance: fmt(totalIncome - totalExpense),
//       rawIncome: totalIncome,
//       rawExpense: totalExpense,
//       rawBalance: totalIncome - totalExpense,
//     };
//   }
  
//   if (toolName === "get_category_spending") {
//     const transactions = await Transaction.find({ userId: authedUserId })
//       .sort({ date: -1 }).limit(50).populate("category").lean();
//     const monthlyTx = transactions.filter(t => t.date.startsWith(currentMonth) && t.type === "expense");
    
//     const spending: Record<string, number> = {};
//     monthlyTx.forEach(t => {
//       const catName = (t.category as unknown as { name: string })?.name || "Unknown";
//       spending[catName] = (spending[catName] || 0) + t.amount;
//     });
    
//     return Object.entries(spending)
//       .sort((a, b) => b[1] - a[1])
//       .map(([cat, amount]) => ({ category: cat, amount: fmt(amount), rawAmount: amount }));
//   }
  
//   if (toolName === "get_budget_status") {
//     const budgets = await Budget.find({ userId: authedUserId }).populate("categoryId").lean();
//     const transactions = await Transaction.find({ userId: authedUserId }).lean();
//     const monthlyTx = transactions.filter(t => t.date.startsWith(currentMonth) && t.type === "expense");
    
//     const currentMonthBudgets = budgets.filter(b => b.month === currentMonth);
//     const categorySpent: Record<string, number> = {};
//     monthlyTx.forEach(t => {
//       const catId = (t.category as unknown as { _id: string })?._id;
//       if (catId) categorySpent[catId] = (categorySpent[catId] || 0) + t.amount;
//     });
    
//     return currentMonthBudgets.map(b => {
//       const catName = (b.categoryId as unknown as { name: string })?.name || "Unknown";
//       const spent = categorySpent[(b.categoryId as unknown as { _id: string })?._id || ""] || 0;
//       const percent = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
//       return { 
//         category: catName, 
//         budget: fmt(b.amount), 
//         spent: fmt(spent), 
//         percent,
//         rawBudget: b.amount,
//         rawSpent: spent,
//       };
//     });
//   }
  
//   if (toolName === "search_transactions") {
//     const keyword = (args.keyword as string || "").toLowerCase();
//     const category = args.category as string;
//     const limit = (args.limit as number) || 10;
    
//     const query: Record<string, unknown> = { userId: authedUserId };
//     if (category) {
//       const cats = await Category.find({ userId: authedUserId, name: { $regex: category, $options: "i" } }).lean();
//       if (cats.length > 0) {
//         query.category = { $in: cats.map(c => c._id) };
//       }
//     }
    
//     const transactions = await Transaction.find(query)
//       .sort({ date: -1 }).limit(limit).populate("category").lean();
    
//     let filtered = transactions;
//     if (keyword) {
//       filtered = transactions.filter(t => 
//         (t.note as string || "").toLowerCase().includes(keyword)
//       );
//     }
    
//     return filtered.slice(0, limit).map(t => ({
//       date: t.date,
//       type: t.type,
//       amount: fmt(t.amount),
//       category: (t.category as unknown as { name: string })?.name || "Unknown",
//       note: t.note || "-",
//       rawAmount: t.amount,
//     }));
//   }
  
//   if (toolName === "get_user_info") {
//     const user = await User.findById(authedUserId).lean();
//     if (!user) return { error: "User not found" };
//     return {
//       name: user.name,
//       email: user.email,
//       income: fmt(user.income || 0),
//       financialGoal: fmt(user.financialGoal || 0),
//       rawIncome: user.income || 0,
//       rawGoal: user.financialGoal || 0,
//     };
//   }
  
//   return { error: "Unknown tool" };
// }

// const tools = [
//   {
//     type: "function" as const,
//     function: {
//       name: "get_financial_summary",
//       description: "Get monthly financial overview - total income, expense, and balance",
//       parameters: {
//         type: "object",
//         properties: {},
//         required: [],
//       },
//     },
//   },
//   {
//     type: "function" as const,
//     function: {
//       name: "get_category_spending", 
//       description: "Get spending breakdown by expense category",
//       parameters: {
//         type: "object",
//         properties: {},
//         required: [],
//       },
//     },
//   },
//   {
//     type: "function" as const,
//     function: {
//       name: "get_budget_status",
//       description: "Check budget usage for each category in current month",
//       parameters: {
//         type: "object",
//         properties: {},
//         required: [],
//       },
//     },
//   },
//   {
//     type: "function" as const,
//     function: {
//       name: "search_transactions",
//       description: "Search transactions by keyword or category",
//       parameters: {
//         type: "object",
//         properties: {
//           keyword: { type: "string", description: "Search keyword in transaction notes" },
//           category: { type: "string", description: "Filter by category name" },
//           limit: { type: "number", description: "Number of results (default 10)" },
//         },
//         required: [],
//       },
//     },
//   },
//   {
//     type: "function" as const,
//     function: {
//       name: "get_user_info",
//       description: "Get user profile information",
//       parameters: {
//         type: "object",
//         properties: {},
//         required: [],
//       },
//     },
//   },
// ];

// export async function action({ request }: { request: Request }) {
//   const body = await request.json();
//   const message = body.message as string;
//   const history = (body.history || []) as ChatHistoryItem[];
//   const userLang = (body.language || "en") as string;

//   if (!message) {
//     return data({ error: "Message is required" }, { status: 400 });
//   }

//   await dbConnect();
  
//   const authedUserId = await getAuthedUserId(request);
//   if (!authedUserId) {
//     return data({ error: "Unauthorized" }, { status: 401 });
//   }

//   const openAiApiKey = process.env.OPENAI_API_KEY;
//   if (!openAiApiKey) {
//     return data({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
//   }

//   try {
//     const OpenAI = (await import("openai")).default;
//     const client = new OpenAI({ apiKey: openAiApiKey });

//     console.log("📨 User message:", message);

//     // Take last 10 messages from history to maintain context
//     const recentHistory = history.slice(-10).map((item) => ({
//       role: item.role === "ai" ? "assistant" as const : "user" as const,
//       content: item.content,
//     }));

//     const currencySymbol = CURRENCY_SYMBOLS[userLang] || "$";
//     const dynamicSystemPrompt = systemPrompt.replace(/₫|\$/g, currencySymbol);
    
//     const messages: any = [
//       { role: "system", content: dynamicSystemPrompt },
//       ...recentHistory,
//       { role: "user", content: message },
//     ];

//     console.log("🤖 Calling OpenAI (step 1 - decide tool)...");
//     let completion = await client.chat.completions.create({
//       model: process.env.OPENAI_MODEL || "gpt-4o-mini",
//       temperature: 0.3,
//       max_tokens: 800,
//       messages,
//       tools,
//       tool_choice: "auto",
//     });

//     const initialResponse = completion.choices[0]?.message;
//     console.log("📝 AI Response:", initialResponse?.content);
//     console.log("🔧 Tool calls:", initialResponse?.tool_calls?.length || 0);

//     // If AI decides to use a tool
//     if (initialResponse?.tool_calls && initialResponse.tool_calls.length > 0) {
//       const toolCall: any = initialResponse.tool_calls[0];
//       const toolName = toolCall.function.name;
//       const args = JSON.parse(toolCall.function.arguments || "{}");

//       console.log(`⚙️ Calling tool: ${toolName}`, args);

//       const toolResult = await queryFinancialData(authedUserId, toolName, args, userLang);

//       console.log("📊 Tool result:", JSON.stringify(toolResult).slice(0, 200) + "...");

//       // Add tool call and result to conversation
//       messages.push({ 
//         role: "assistant", 
//         content: initialResponse.content || "", 
//         tool_calls: [toolCall] 
//       });
//       messages.push({
//         role: "tool",
//         tool_call_id: toolCall.id,
//         content: JSON.stringify(toolResult),
//       });

//       console.log("🤖 Calling OpenAI (step 2 - generate response)...");
//       completion = await client.chat.completions.create({
//         model: process.env.OPENAI_MODEL || "gpt-4o-mini",
//         temperature: 0.3,
//         max_tokens: 800,
//         messages,
//       });
//       console.log("✅ Final response generated");
//     }

//     let response = completion.choices[0]?.message?.content?.trim() ||
//       "Xin lỗi, tôi không thể tạo phản hồi.";
    
//     // Remove all markdown formatting - keep only plain text
//     // Remove bold markers
//     response = response.replace(/\*\*\*/g, "");
//     response = response.replace(/\*\*/g, "");
//     // Ensure proper line breaks are preserved
//     response = response.replace(/\n{3,}/g, "\n\n");
    
//     return data({ response });
//   } catch (error) {
//     console.error("Chat error:", error);
//     const err = error as { message?: string; status?: number };
//     return data(
//       { error: err.message || "Error calling AI" },
//       { status: 500 },
//     );
//   }
// }


import { data } from "react-router";
import dbConnect from "~/lib/db";
import { User } from "~/models/User";
import { Transaction } from "~/models/Transaction";
import { Category } from "~/models/Category";
import { Budget } from "~/models/Budget";
import { getAuthedUserId } from "~/lib/auth/requireAuth";

type ChatHistoryItem = {
  role: "user" | "ai";
  content: string;
};

const systemPrompt = `You are Centsible, a smart personal finance assistant. Your job is to help users understand their spending and provide financial advice.

When user asks about their finances, you should use the available tools to get accurate data instead of guessing.

Use the category filter in search_transactions to find transactions by category name.

Available tools:
- get_financial_summary: Get monthly overview (total income, expense, balance)
- get_category_spending: Get spending breakdown by category  
- get_budget_status: Check budget usage for each category
- get_user_info: Get user profile (income, goal)

Guidelines:
- Use tools to get real data before answering
- **CRITICAL**: When displaying amounts from tool results, use the EXACT formatted values (totalIncome, totalExpense, amount, spent, budget fields) - they already include the correct currency symbol. DO NOT add or replace currency symbols.
- Format responses clearly with line breaks and structure:
  * Use emojis for visual appeal (📊, 💰, ✅, ⚠️, 💡)
  * Use numbering (1., 2., 3.) or bullet points (•) for lists
  * Use blank lines to separate sections
  * Keep responses short and easy to scan
- Warn if spending exceeds budget
- Use 50/30/20 rule for budget recommendations when asked
- Language: match the user's language (Vietnamese or English)

Example format (amounts from tools are already formatted with currency):
📊 TÓM TẮT TÀI CHÍNH THÁNG NÀY

Thu nhập: {use totalIncome from tool}
Chi tiêu: {use totalExpense from tool}
Còn lại: {use balance from tool}

💡 NHẬN XÉT
Bạn đang tiết kiệm được 20% thu nhập - rất tốt! Hãy tiếp tục duy trì.`;

const CURRENCY_SYMBOLS: Record<string, string> = {
  vi: "₫", en: "$", bg: "лв.", cs: "Kč", da: "kr", de: "€", el: "€", es: "€", et: "€", fi: "€", fr: "€", ga: "€", hr: "€", hu: "Ft", it: "€", lt: "€", lv: "€", mt: "€", nl: "€", pl: "zł", pt: "€", ro: "lei", sk: "€", sl: "€", sv: "kr",
};

const CURRENCY_LOCALES: Record<string, string> = {
  vi: "vi-VN", en: "en-US", bg: "bg-BG", cs: "cs-CZ", da: "da-DK", de: "de-DE", el: "el-GR", es: "es-ES", et: "et-EE", fi: "fi-FI", fr: "fr-FR", ga: "ga-IE", hr: "hr-HR", hu: "hu-HU", it: "it-IT", lt: "lt-LT", lv: "lv-LV", mt: "mt-MT", nl: "nl-NL", pl: "pl-PL", pt: "pt-PT", ro: "ro-RO", sk: "sk-SK", sl: "sl-SI", sv: "sv-SE",
};

function formatAmount(amount: number, lang: string): string {
  const locale = CURRENCY_LOCALES[lang] || "en-US";
  const symbol = CURRENCY_SYMBOLS[lang] || "$";
  const decimals = lang === "vi" || lang === "hu" ? 0 : 2;
  
  if (decimals === 0) {
    return new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount) + " " + symbol;
  }
  return symbol + new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

function detectLanguage(text: string): "vi" | "en" {
  const vietnameseChars = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổõộùúủũụưừứửữựỳýỵỷỹ]/i;
  return vietnameseChars.test(text) ? "vi" : "en";
}

async function queryFinancialData(authedUserId: string, toolName: string, args: Record<string, unknown>, lang: string) {
  await dbConnect();
  
  const fmt = (amount: number) => formatAmount(amount, lang);
  const currentMonth = new Date().toISOString().slice(0, 7);

  if (toolName === "get_financial_summary") {
    const transactions = await Transaction.find({ userId: authedUserId }).sort({ date: -1 }).limit(50).lean();
    const monthlyTx = transactions.filter(t => t.date.startsWith(currentMonth));
    const totalIncome = monthlyTx.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const totalExpense = monthlyTx.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    
    return {
      month: currentMonth,
      totalIncome: fmt(totalIncome),
      totalExpense: fmt(totalExpense),
      balance: fmt(totalIncome - totalExpense),
      rawIncome: totalIncome,
      rawExpense: totalExpense,
      rawBalance: totalIncome - totalExpense,
    };
  }
  
  if (toolName === "get_category_spending") {
    const transactions = await Transaction.find({ userId: authedUserId })
      .sort({ date: -1 }).limit(50).populate("category").lean();
    const monthlyTx = transactions.filter(t => t.date.startsWith(currentMonth) && t.type === "expense");
    
    const spending: Record<string, number> = {};
    monthlyTx.forEach(t => {
      const catName = (t.category as unknown as { name: string })?.name || "Unknown";
      spending[catName] = (spending[catName] || 0) + t.amount;
    });
    
    return Object.entries(spending)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, amount]) => ({ category: cat, amount: fmt(amount), rawAmount: amount }));
  }
  
  if (toolName === "get_budget_status") {
    const budgets = await Budget.find({ userId: authedUserId }).populate("categoryId").lean();
    const transactions = await Transaction.find({ userId: authedUserId }).lean();
    const monthlyTx = transactions.filter(t => t.date.startsWith(currentMonth) && t.type === "expense");
    
    const currentMonthBudgets = budgets.filter(b => b.month === currentMonth);
    const categorySpent: Record<string, number> = {};
    monthlyTx.forEach(t => {
      const catId = (t.category as unknown as { _id: string })?._id;
      if (catId) categorySpent[catId] = (categorySpent[catId] || 0) + t.amount;
    });
    
    return currentMonthBudgets.map(b => {
      const catName = (b.categoryId as unknown as { name: string })?.name || "Unknown";
      const spent = categorySpent[(b.categoryId as unknown as { _id: string })?._id || ""] || 0;
      const percent = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
      return { 
        category: catName, 
        budget: fmt(b.amount), 
        spent: fmt(spent), 
        percent,
        rawBudget: b.amount,
        rawSpent: spent,
      };
    });
  }
  
  if (toolName === "search_transactions") {
    const keyword = (args.keyword as string || "").toLowerCase();
    const category = args.category as string;
    const limit = (args.limit as number) || 10;
    
    const query: Record<string, unknown> = { userId: authedUserId };
    if (category) {
      const cats = await Category.find({ userId: authedUserId, name: { $regex: category, $options: "i" } }).lean();
      if (cats.length > 0) {
        query.category = { $in: cats.map(c => c._id) };
      }
    }
    
    const transactions = await Transaction.find(query)
      .sort({ date: -1 }).limit(limit).populate("category").lean();
    
    let filtered = transactions;
    if (keyword) {
      filtered = transactions.filter(t => 
        (t.note as string || "").toLowerCase().includes(keyword)
      );
    }
    
    return filtered.slice(0, limit).map(t => ({
      date: t.date,
      type: t.type,
      amount: fmt(t.amount),
      category: (t.category as unknown as { name: string })?.name || "Unknown",
      note: t.note || "-",
      rawAmount: t.amount,
    }));
  }
  
  if (toolName === "get_user_info") {
    const user = await User.findById(authedUserId).lean();
    if (!user) return { error: "User not found" };
    return {
      name: user.name,
      email: user.email,
      income: fmt(user.income || 0),
      financialGoal: fmt(user.financialGoal || 0),
      rawIncome: user.income || 0,
      rawGoal: user.financialGoal || 0,
    };
  }
  
  return { error: "Unknown tool" };
}

const tools = [
  {
    type: "function" as const,
    function: {
      name: "get_financial_summary",
      description: "Get monthly financial overview - total income, expense, and balance",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_category_spending", 
      description: "Get spending breakdown by expense category",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_budget_status",
      description: "Check budget usage for each category in current month",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "search_transactions",
      description: "Search transactions by keyword or category",
      parameters: {
        type: "object",
        properties: {
          keyword: { type: "string", description: "Search keyword in transaction notes" },
          category: { type: "string", description: "Filter by category name" },
          limit: { type: "number", description: "Number of results (default 10)" },
        },
        required: [],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_user_info",
      description: "Get user profile information",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
];

export async function action({ request }: { request: Request }) {
  const body = await request.json();
  const message = body.message as string;
  const history = (body.history || []) as ChatHistoryItem[];
  const userLang = (body.language || "en") as string;

  if (!message) {
    return data({ error: "Message is required" }, { status: 400 });
  }

  await dbConnect();
  
  const authedUserId = await getAuthedUserId(request);
  if (!authedUserId) {
    return data({ error: "Unauthorized" }, { status: 401 });
  }

  const openAiApiKey = process.env.OPENAI_API_KEY;
  if (!openAiApiKey) {
    return data({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
  }

  try {
    const OpenAI = (await import("openai")).default;
    const client = new OpenAI({ apiKey: openAiApiKey });

    console.log("📨 User message:", message);

    // Take last 10 messages from history to maintain context
    const recentHistory = history.slice(-10).map((item) => ({
      role: item.role === "ai" ? "assistant" as const : "user" as const,
      content: item.content,
    }));
    
    const messages: any = [
      { role: "system", content: systemPrompt },
      ...recentHistory,
      { role: "user", content: message },
    ];

    console.log("🤖 Calling OpenAI (step 1 - decide tool)...");
    let completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.3,
      max_tokens: 800,
      messages,
      tools,
      tool_choice: "auto",
    });

    const initialResponse = completion.choices[0]?.message;
    console.log("📝 AI Response:", initialResponse?.content);
    console.log("🔧 Tool calls:", initialResponse?.tool_calls?.length || 0);

    // If AI decides to use a tool
    if (initialResponse?.tool_calls && initialResponse.tool_calls.length > 0) {
      const toolCall: any = initialResponse.tool_calls[0];
      const toolName = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments || "{}");

      console.log(`⚙️ Calling tool: ${toolName}`, args);

      const toolResult = await queryFinancialData(authedUserId, toolName, args, userLang);

      console.log("📊 Tool result:", JSON.stringify(toolResult).slice(0, 200) + "...");

      // Add tool call and result to conversation
      messages.push({ 
        role: "assistant", 
        content: initialResponse.content || "", 
        tool_calls: [toolCall] 
      });
      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      });

      console.log("🤖 Calling OpenAI (step 2 - generate response)...");
      completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 800,
        messages,
      });
      console.log("✅ Final response generated");
    }

    let response = completion.choices[0]?.message?.content?.trim() ||
      "Xin lỗi, tôi không thể tạo phản hồi.";
    
    // Remove all markdown formatting - keep only plain text
    // Remove bold markers
    response = response.replace(/\*\*\*/g, "");
    response = response.replace(/\*\*/g, "");
    // Ensure proper line breaks are preserved
    response = response.replace(/\n{3,}/g, "\n\n");
    
    return data({ response });
  } catch (error) {
    console.error("Chat error:", error);
    const err = error as { message?: string; status?: number };
    return data(
      { error: err.message || "Error calling AI" },
      { status: 500 },
    );
  }
}