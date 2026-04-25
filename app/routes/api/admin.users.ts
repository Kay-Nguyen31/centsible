import { data } from "react-router";
import dbConnect from "~/lib/db";
import { User } from "~/models/User";
import { Transaction } from "~/models/Transaction";
import { Category } from "~/models/Category";
import { Budget } from "~/models/Budget";
import { RefreshToken } from "~/models/RefreshToken";
import { requireAdmin } from "~/lib/auth/requireAuth";

export async function loader({ request }: { request: Request }) {
  const adminId = await requireAdmin(request);
  if (!adminId) {
    return data({ error: "Admin access required" }, { status: 403 });
  }

  await dbConnect();

  try {
    const users = await User.find({ _id: { $ne: adminId } })
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const [transactionCount, categoryCount, budgetCount] = await Promise.all([
          Transaction.countDocuments({ userId: user._id }),
          Category.countDocuments({ userId: user._id }),
          Budget.countDocuments({ userId: user._id }),
        ]);
        
        return {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          transactionCount,
          categoryCount,
          budgetCount,
        };
      })
    );

    return data({ users: usersWithStats });
  } catch (error) {
    console.error("Admin users error:", error);
    return data({ error: "Failed to fetch users" }, { status: 500 });
  }
}

export async function action({ request }: { request: Request }) {
  const adminId = await requireAdmin(request);
  if (!adminId) {
    return data({ error: "Admin access required" }, { status: 403 });
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  const userId = formData.get("userId") as string;

  if (!userId) {
    return data({ error: "User ID required" }, { status: 400 });
  }

  if (userId === adminId) {
    return data({ error: "Cannot modify own account" }, { status: 400 });
  }

  await dbConnect();

  if (intent === "delete") {
    try {
      await Transaction.deleteMany({ userId });
      await Category.deleteMany({ userId });
      await Budget.deleteMany({ userId });
      await RefreshToken.deleteMany({ userId });
      await User.findByIdAndDelete(userId);

      return data({ success: true, message: "User deleted successfully" });
    } catch (error) {
      console.error("Delete user error:", error);
      return data({ error: "Failed to delete user" }, { status: 500 });
    }
  }

  if (intent === "promote" || intent === "demote") {
    try {
      const newRole = intent === "promote" ? "admin" : "user";
      await User.findByIdAndUpdate(userId, { role: newRole });

      return data({ success: true, message: `User ${intent === "promote" ? "promoted" : "demoted"} successfully` });
    } catch (error) {
      console.error("Update role error:", error);
      return data({ error: "Failed to update user role" }, { status: 500 });
    }
  }

  return data({ error: "Invalid action" }, { status: 400 });
}