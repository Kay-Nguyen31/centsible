import { data } from "react-router";
import dbConnect from "~/lib/db";
import { Transaction, type ITransaction } from "~/models/Transaction";
import { Category } from "~/models/Category";
import { getAuthedUserId } from "~/lib/auth/requireAuth";

export async function loader({ request }: { request: Request }) {
  try {
    await dbConnect();
    
    const authedUserId = await getAuthedUserId(request);
    if (!authedUserId) {
      return data({ error: "Unauthorized" }, { status: 401 });
    }
    
    const url = new URL(request.url);
    const month = url.searchParams.get("month");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    
    let query: Record<string, unknown> = { userId: authedUserId };
    
    if (month) {
      query.date = { $regex: `^${month}` };
    } else if (startDate || endDate) {
      const dateFilter: Record<string, unknown> = {};
      if (startDate) dateFilter.$gte = startDate;
      if (endDate) dateFilter.$lte = endDate;
      query.date = dateFilter;
    }
    
    const transactions = await Transaction.find(query)
      .populate("category")
      .sort({ date: -1 })
      .lean();
    
    return data({ transactions });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return data({ error: "Failed to fetch transactions" }, { status: 500 });
  }
}

export async function action({ request }: { request: Request }) {
  try {
    await dbConnect();
    
    const method = request.method;
    const authedUserId = await getAuthedUserId(request);
    if (!authedUserId) {
      return data({ error: "Unauthorized" }, { status: 401 });
    }
    
    const contentType = request.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    
    let dataObj: Record<string, unknown> = {};
    
    if (isJson) {
      dataObj = await request.json();
    } else {
      const formData = await request.formData();
      formData.forEach((value, key) => {
        dataObj[key] = value;
      });
    }
    
    if (method === "POST") {
      console.log("POST /api/transactions", { dataObj, authedUserId });
      const { amount, type, category, date, note } = dataObj;
      
      if (!amount || !type || !category || !date) {
        console.log("Missing fields:", { amount, type, category, date });
        return data({ error: "Missing required fields" }, { status: 400 });
      }
      
      const { Types } = await import("mongoose");
      
      const transaction = await Transaction.create({
        amount: Number(amount),
        type: type as "income" | "expense",
        category: new Types.ObjectId(category as string),
        date: date as string,
        note: (note as string) || "",
        userId: authedUserId,
      });
      
      await transaction.populate("category");
      
      return data({ transaction });
    }
    
    if (method === "PUT") {
      const id = dataObj.id as string;
      const { amount, type, category, date, note } = dataObj;
      
      const updateData: Partial<ITransaction> = {};
      if (amount) updateData.amount = Number(amount);
      if (type) updateData.type = type as "income" | "expense";
      if (category) {
        const { Types } = await import("mongoose");
        updateData.category = new Types.ObjectId(category as string);
      }
      if (date) updateData.date = date as string;
      if (note !== undefined) updateData.note = note as string;
      
      const transaction = await Transaction.findByIdAndUpdate(id, updateData, { new: true })
        .populate("category");
      
      return data({ transaction });
    }
    
    if (method === "DELETE") {
      const id = dataObj.id as string;
      
      await Transaction.findByIdAndDelete(id);
      
      return data({ success: true });
    }
    
    return data({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    console.error("Transaction error:", error);
    return data({ error: "Failed to process transaction" }, { status: 500 });
  }
}
