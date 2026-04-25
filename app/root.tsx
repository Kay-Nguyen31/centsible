import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { AppShell } from "~/components/AppShell";

export const meta: Route.MetaFunction = () => [
  { title: "Centsible" },
];

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <Meta />
        <Links />
      </head>
      <body className="bg-slate-900 antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

import { AppProvider } from "~/lib/AppContext";
import { AuthProvider } from "~/lib/auth/AuthContext";

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <AppShell><Outlet /></AppShell>
      </AuthProvider>
    </AppProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Lỗi!";
  let details = "Đã xảy ra lỗi không mong muốn.";

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Lỗi";
    details = error.status === 404 ? "Không tìm thấy trang." : error.statusText || details;
  }

  return (
    <AppProvider>
      <AppShell>
        <div className="flex flex-col items-center justify-center h-full p-8 text-center">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-4 animate-pulse">
            <span className="text-5xl">😵</span>
          </div>
          <h1 className="text-3xl font-bold text-slate-900">{message}</h1>
          <p className="text-slate-600 mt-2">{details}</p>
          <a href="/" className="mt-8 px-8 py-4 bg-emerald-500 text-white rounded-2xl font-semibold shadow-lg shadow-emerald-500/30">
            ← Về trang chủ
          </a>
        </div>
      </AppShell>
    </AppProvider>
  );
}