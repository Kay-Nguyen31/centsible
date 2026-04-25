import { data } from "react-router";
import dbConnect from "~/lib/db";
import { User, type IUser } from "~/models/User";
import { getAuthedUserId } from "~/lib/auth/requireAuth";

export async function loader({ request }: { request: Request }) {
  try {
    await dbConnect();

    const authedUserId = await getAuthedUserId(request);
    if (!authedUserId) {
      return data({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await User.findById(authedUserId).lean();
    if (!user) {
      return data({ user: null });
    }
    
    const userData = user as unknown as { role?: string };
    return data({ user: { 
      name: user.name, 
      email: user.email, 
      income: user.income, 
      financialGoal: user.financialGoal,
      role: userData.role || "user"
    } });
  } catch (error) {
    console.error("Error fetching user:", error);
    return data({ error: "Failed to fetch user" }, { status: 500 });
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
    
    if (method === "POST" || method === "PUT") {
      const { name, email, income, financialGoal } = dataObj;
      
      const updateData: Partial<IUser> = {};
      if (name) updateData.name = name as string;
      if (email) updateData.email = email as string;
      if (Number.isFinite(Number(income)) && Number(income) >= 0) updateData.income = Number(income);
      if (Number.isFinite(Number(financialGoal)) && Number(financialGoal) >= 0) {
        updateData.financialGoal = Number(financialGoal);
      }
      
      const user = await User.findOneAndUpdate(
        { _id: authedUserId },
        updateData,
        { upsert: true, new: true }
      );
      
return data({ user: { name: user.name, email: user.email, income: user.income, financialGoal: user.financialGoal, role: (user as any).role || "user" } });
    }
    
    return data({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    console.error("User error:", error);
    return data({ error: "Failed to process user" }, { status: 500 });
  }
}
