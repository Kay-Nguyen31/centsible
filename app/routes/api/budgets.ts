import { data } from "react-router";
import dbConnect from "~/lib/db";
import { Budget, type IBudget } from "~/models/Budget";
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
    
    let query: Record<string, unknown> = { userId: authedUserId };
    if (month) query.month = month;
    
    const budgets = await Budget.find(query)
      .populate("categoryId")
      .lean();
    
    return data({ budgets });
  } catch (error) {
    console.error("Error fetching budgets:", error);
    return data({ error: "Failed to fetch budgets" }, { status: 500 });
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
      const { categoryId, amount, month } = dataObj;
      
      if (!categoryId || !month || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
        return data({ error: "Missing required fields" }, { status: 400 });
      }
      
      const { Types } = await import("mongoose");
      
      const budget = await Budget.findOneAndUpdate(
        { userId: authedUserId, month: month as string, categoryId: new Types.ObjectId(categoryId as string) },
        { amount: Number(amount), userId: authedUserId },
        { upsert: true, new: true }
      ).populate("categoryId");
      
      return data({ budget });
    }
    
    if (method === "PUT") {
      const id = dataObj.id as string;
      const { amount } = dataObj;
      
      if (!id) {
        return data({ error: "Budget id is required" }, { status: 400 });
      }
      
      const updateData: Partial<IBudget> = {};
      if (Number.isFinite(Number(amount)) && Number(amount) > 0) updateData.amount = Number(amount);
      
      const budget = await Budget.findByIdAndUpdate(id, updateData, { new: true })
        .populate("categoryId");
      
      return data({ budget });
    }
    
    if (method === "DELETE") {
      const id = dataObj.id as string;
      
      await Budget.findByIdAndDelete(id);
      
      return data({ success: true });
    }
    
    return data({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    console.error("Budget error:", error);
    return data({ error: "Failed to process budget" }, { status: 500 });
  }
}
