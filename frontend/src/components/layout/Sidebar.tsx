import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard, Briefcase, Users, FileText, ClipboardList,
  Award, Calendar, Bell, Settings, Shield, LogOut, ChevronLeft, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const candidateLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/jobs', icon: Briefcase, label: 'Browse Jobs' },
  { to: '/my-applications', icon: FileText, label: 'My Applications' },
  { to: '/profile', icon: Settings, label: 'Profile' },
];

const hrLinks = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/manage-jobs', icon: Briefcase, label: 'Job Management' },
  { to: '/applications', icon: FileText, label: 'Applications' },
  { to: '/manage-tests', icon: ClipboardList, label: 'Tests' },
  { to: '/scoring', icon: Award, label: 'Scoring' },
  { to: '/interviews', icon: Calendar, label: 'Interviews' },
  { to: '/candidates', icon: Users, label: 'Candidates' },
];

const adminLinks = [
  ...hrLinks,
  { to: '/audit-logs', icon: Shield, label: 'Audit Logs' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const links = user?.role === 'admin' ? adminLinks : user?.role === 'hr' ? hrLinks : candidateLinks;

  return (
    <>
      <div className={cn(
        "fixed left-0 top-0 h-full bg-zinc-900 text-white transition-all duration-300 z-40 flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}>
        <div className="flex items-center justify-between p-4 border-b border-zinc-700">
          {!collapsed && (
            <Link to="/dashboard" className="text-xl font-bold text-blue-400">
              RecruitPro
            </Link>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {links.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm font-medium",
                location.pathname === to
                  ? "bg-blue-600 text-white"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800"
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </Link>
          ))}
        </nav>

        <div className="p-2 border-t border-zinc-700">
          <Link
            to="/notifications"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 text-sm"
          >
            <Bell className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>Notifications</span>}
          </Link>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800 w-full text-sm"
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
          {!collapsed && user && (
            <div className="px-3 py-2 text-xs text-zinc-500">
              {user.first_name} {user.last_name}
              <span className="ml-1 px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-400 uppercase text-[10px]">
                {user.role}
              </span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
