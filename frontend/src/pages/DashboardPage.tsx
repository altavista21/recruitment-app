import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Briefcase, Users, FileText, TrendingUp, Clock, CheckCircle, Loader2 } from 'lucide-react';
import type { Application, DashboardStats } from '@/types';

const statusColors: Record<string, string> = {
  applied: 'bg-blue-100 text-blue-800',
  screening: 'bg-yellow-100 text-yellow-800',
  testing: 'bg-purple-100 text-purple-800',
  interview: 'bg-indigo-100 text-indigo-800',
  offered: 'bg-green-100 text-green-800',
  hired: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

function CandidateDashboard() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/applications/my').then(({ data }) => {
      setApplications(data.applications);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">My Dashboard</h1>
          <p className="text-zinc-500">Track your applications and tests</p>
        </div>
        <Button asChild><Link to="/jobs">Browse Jobs</Link></Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-100"><FileText className="h-6 w-6 text-blue-600" /></div>
            <div>
              <p className="text-2xl font-bold">{applications.length}</p>
              <p className="text-sm text-zinc-500">Total Applications</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-yellow-100"><Clock className="h-6 w-6 text-yellow-600" /></div>
            <div>
              <p className="text-2xl font-bold">{applications.filter(a => ['applied', 'screening', 'testing', 'interview'].includes(a.status)).length}</p>
              <p className="text-sm text-zinc-500">In Progress</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-100"><CheckCircle className="h-6 w-6 text-green-600" /></div>
            <div>
              <p className="text-2xl font-bold">{applications.filter(a => a.status === 'offered' || a.status === 'hired').length}</p>
              <p className="text-sm text-zinc-500">Offers</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>My Applications</CardTitle></CardHeader>
        <CardContent>
          {applications.length === 0 ? (
            <div className="text-center py-8 text-zinc-500">
              <Briefcase className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
              <p>No applications yet.</p>
              <Button asChild variant="link"><Link to="/jobs">Browse open positions</Link></Button>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div key={app.id} className="flex items-center justify-between p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors">
                  <div>
                    <h3 className="font-medium text-zinc-900">{app.job?.title}</h3>
                    <p className="text-sm text-zinc-500">{app.job?.department} • {app.job?.location}</p>
                    <p className="text-xs text-zinc-400 mt-1">Applied {new Date(app.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={statusColors[app.status] || 'bg-zinc-100 text-zinc-800'}>
                      {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                    </Badge>
                    {app.test_assignments && app.test_assignments.filter(t => t.status === 'pending').length > 0 && (
                      <Button size="sm" asChild>
                        <Link to={`/test/${app.test_assignments.find(t => t.status === 'pending')?.id}`}>Take Test</Link>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentApps, setRecentApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then(({ data }) => {
      setStats(data.stats);
      setRecentApps(data.recentApplications);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Admin Dashboard</h1>
        <p className="text-zinc-500">Overview of recruitment activities</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-100"><Users className="h-6 w-6 text-blue-600" /></div>
            <div>
              <p className="text-2xl font-bold">{stats?.totalCandidates || 0}</p>
              <p className="text-sm text-zinc-500">Total Candidates</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-100"><Briefcase className="h-6 w-6 text-green-600" /></div>
            <div>
              <p className="text-2xl font-bold">{stats?.openJobs || 0}</p>
              <p className="text-sm text-zinc-500">Open Positions</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-100"><FileText className="h-6 w-6 text-purple-600" /></div>
            <div>
              <p className="text-2xl font-bold">{stats?.totalApplications || 0}</p>
              <p className="text-sm text-zinc-500">Applications</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-yellow-100"><TrendingUp className="h-6 w-6 text-yellow-600" /></div>
            <div>
              <p className="text-2xl font-bold">{stats?.totalJobs || 0}</p>
              <p className="text-sm text-zinc-500">Total Jobs</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {stats?.applicationsByStatus && stats.applicationsByStatus.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Applications by Status</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {stats.applicationsByStatus.map((s) => (
                <div key={s.status} className="p-3 rounded-lg bg-zinc-50 text-center">
                  <p className="text-lg font-bold text-zinc-900">{s.count}</p>
                  <p className="text-sm text-zinc-500 capitalize">{s.status}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Recent Applications</CardTitle>
            <Button variant="outline" size="sm" asChild><Link to="/applications">View All</Link></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentApps.map((app) => (
              <div key={app.id} className="flex items-center justify-between p-3 rounded-lg border border-zinc-200">
                <div>
                  <p className="font-medium text-zinc-900">{app.candidate?.first_name} {app.candidate?.last_name}</p>
                  <p className="text-sm text-zinc-500">{app.job?.title}</p>
                </div>
                <Badge className={statusColors[app.status]}>{app.status}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  return user?.role === 'candidate' ? <CandidateDashboard /> : <AdminDashboard />;
}
