import { data } from "react-router";
import dbConnect from "~/lib/db";
import { Category, type ICategory } from "~/models/Category";
import { getAuthedUserId } from "~/lib/auth/requireAuth";

export async function loader({ request }: { request: Request }) {
  try {
    await dbConnect();
    
    const authedUserId = await getAuthedUserId(request);
    if (!authedUserId) {
      return data({ error: "Unauthorized" }, { status: 401 });
    }
    
    const categories = await Category.find({ userId: authedUserId }).lean();
    
    return data({ categories });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return data({ error: "Failed to fetch categories" }, { status: 500 });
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
      const { name, icon, color, type } = dataObj;
      
      if (!name || !icon || !color || !type) {
        return data({ error: "Missing required fields" }, { status: 400 });
      }
      
      const category = await Category.create({
        name: name as string,
        icon: icon as string,
        color: color as string,
        type: type as "fixed" | "variable" | "income",
        userId: authedUserId,
      });
      
      return data({ category });
    }
    
    if (method === "PUT") {
      const id = dataObj.id as string;
      const { name, icon, color, type } = dataObj;
      
      const updateData: Partial<ICategory> = {};
      if (name) updateData.name = name as string;
      if (icon) updateData.icon = icon as string;
      if (color) updateData.color = color as string;
      if (type) updateData.type = type as "fixed" | "variable" | "income";
      
      const category = await Category.findByIdAndUpdate(id, updateData, { new: true });
      
      return data({ category });
    }
    
    if (method === "DELETE") {
      const id = dataObj.id as string;
      
      await Category.findByIdAndDelete(id);
      
      return data({ success: true });
    }
    
    return data({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    console.error("Category error:", error);
    return data({ error: "Failed to process category" }, { status: 500 });
  }
}
