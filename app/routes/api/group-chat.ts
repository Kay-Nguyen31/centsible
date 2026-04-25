import { data } from "react-router";
import { getAuthedUserId } from "~/lib/auth/requireAuth";
import dbConnect from "~/lib/db";
import { User } from "~/models/User";
import { addGroupMessage, getGroupMessages, type ChatMessage } from "~/lib/group-chat.server";

export async function loader({ request }: { request: Request }) {
  const userId = await getAuthedUserId(request);
  if (!userId) {
    return data({ error: "Unauthorized" }, { status: 401 });
  }

  return data({ messages: getGroupMessages() });
}

export async function action({ request }: { request: Request }) {
  const userId = await getAuthedUserId(request);
  if (!userId) {
    return data({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== "string") {
    return data({ error: "Content is required" }, { status: 400 });
  }

  await dbConnect();
  const user = await User.findById(userId).select("name").lean();
  if (!user) {
    return data({ error: "User not found" }, { status: 404 });
  }

  const newMessage: ChatMessage = {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
    userId,
    userName: user.name,
    content,
    timestamp: Date.now(),
  };

  // Add to in-memory cache
  addGroupMessage(newMessage);

  // Trigger Socket.io event via global instance
  const io = (global as any).io;
  if (io) {
    io.emit("new-message", newMessage);
  }

  return data({ success: true, message: newMessage });
}
