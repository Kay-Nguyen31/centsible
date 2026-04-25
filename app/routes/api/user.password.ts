import { data } from "react-router";
import bcrypt from "bcryptjs";
import dbConnect from "~/lib/db";
import { User } from "~/models/User";
import { getAuthedUserId } from "~/lib/auth/requireAuth";

export async function action({ request }: { request: Request }) {
  const method = request.method;
  
  if (method !== "POST") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  await dbConnect();
  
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

  const { currentPassword, newPassword } = dataObj;

  if (!currentPassword || !newPassword) {
    return data({ error: "Current password and new password are required" }, { status: 400 });
  }

  if (typeof newPassword !== "string" || newPassword.length < 6) {
    return data({ error: "New password must be at least 6 characters" }, { status: 400 });
  }

  try {
    const user = await User.findById(authedUserId);
    
    if (!user) {
      return data({ error: "User not found" }, { status: 404 });
    }

    if (user.password) {
      const isMatch = await user.comparePassword(currentPassword as string);
      if (!isMatch) {
        return data({ error: "Current password is incorrect" }, { status: 400 });
      }
    }

    user.password = await bcrypt.hash(newPassword as string, 12);
    await user.save();

    return data({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    return data({ error: "Failed to change password" }, { status: 500 });
  }
}