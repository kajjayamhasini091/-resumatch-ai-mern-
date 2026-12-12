import React from "react";
import {
  Activity,
  Briefcase,
  Compass,
  Cpu,
  FileText,
  Home,
  LogOut,
  Map,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import type { HealthInfo, PageRoute, UserInfo } from "../types";

interface LayoutProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  user: UserInfo | null;
  profileCompletion: number;
  health: HealthInfo | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: PageRoute;
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  { id: "hub", label: "Home Journeys", icon: Home, accent: "from-indigo-500 to-violet-600" },
  { id: "profile", label: "Master Profile", icon: User, accent: "from-emerald-500 to-teal-600" },
  { id: "wizard", label: "Resume Studio", icon: FileText, accent: "from-violet-500 to-purple-600" },
  { id: "ats", label: "ATS Scanner", icon: Activity, accent: "from-sky-500 to-cyan-600" },
  { id: "weakness", label: "Weakness & Readiness", icon: Compass, accent: "from-rose-500 to-orange-500" },
  { id: "roadmap", label: "Learning Roadmap", icon: Map, accent: "from-amber-500 to-orange-500" },
  { id: "career", label: "Career Suite", icon: Briefcase, accent: "from-cyan-500 to-blue-600" },
  { id: "privacy", label: "Privacy & Stack", icon: ShieldCheck, accent: "from-slate-600 to-slate-800" },
];

export const Layout: React.FC<LayoutProps> = ({
  activeRoute,
  onNavigate,
  user,
  profileCompletion,
  health,
  onOpenAuth,
  onLogout,
  children,
}) => {
  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar */}
      <aside className="sticky top-0 z-30 flex flex-col justify-between border-b border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-md lg:h-screen lg:w-72 lg:border-b-0 lg:border-r lg:py-6">
        <div>
          <button
            onClick={() => onNavigate("hub")}
            className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-slate-50"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                ResuMatch <span className="text-indigo-600">AI</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Free-First Career Companion
              </div>
            </div>
          </button>

          {/* Profile Completion Card */}
          {user && (
            <div className="mt-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-cyan-50/70 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Master Profile</span>
                <span className="font-mono text-indigo-700">{profileCompletion}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/90">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.max(4, profileCompletion)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Powers resumes, weakness report & job matches
              </p>
            </div>
          )}

          {/* Navigation */}
          <nav className="mt-5 flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`group flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                      isActive
                        ? `bg-gradient-to-br ${item.accent} text-white`
                        : "bg-slate-100 text-slate-500 group-hover:bg-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Status & Auth */}
        <div className="mt-4 hidden space-y-3 lg:block">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Cpu className="h-3.5 w-3.5 text-indigo-600" />
                AI Engine
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  health?.ollama.available
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-sky-100 text-sky-700"
                }`}
              >
                {health?.ollama.available ? `Ollama (${health.ollama.configured_model})` : "Local NLP Active"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {health?.ollama.available
                ? "Local open LLM connected."
                : "100% free built-in engine (Ollama optional)."}
            </p>
          </div>

          {user ? (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-800">{user.full_name}</div>
                <div className="truncate text-[11px] text-slate-500">
                  {user.is_guest ? "Demo Student Session" : user.email}
                </div>
              </div>
              <button
                onClick={onLogout}
                title="Sign out"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-105"
            >
              Sign In / Demo Mode
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
};
