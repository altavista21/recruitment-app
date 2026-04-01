import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Application } from '@/types';

const statusColors: Record<string, string> = {
  applied: 'bg-blue-100 text-blue-800', screening: 'bg-yellow-100 text-yellow-800',
  testing: 'bg-purple-100 text-purple-800', interview: 'bg-indigo-100 text-indigo-800',
  offered: 'bg-green-100 text-green-800', hired: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function MyApplicationsPage() {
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
          <h1 className="text-2xl font-bold text-zinc-900">My Applications</h1>
          <p className="text-zinc-500">Track your job applications</p>
        </div>
        <Button asChild><Link to="/jobs">Browse Jobs</Link></Button>
      </div>

      {applications.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-zinc-500">
            <Briefcase className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
            <p className="mb-2">You haven't applied to any jobs yet.</p>
            <Button asChild variant="link"><Link to="/jobs">Browse open positions</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <Card key={app.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-zinc-900">{app.job?.title}</h3>
                      <Badge className={statusColors[app.status]}>
                        {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                      </Badge>
                    </div>
                    <div className="flex gap-4 text-sm text-zinc-500">
                      {app.job?.department && <span>{app.job.department}</span>}
                      {app.job?.location && <span>{app.job.location}</span>}
                      <span>Applied {new Date(app.created_at).toLocaleDateString()}</span>
                    </div>
                    {app.cover_letter && (
                      <p className="text-sm text-zinc-600 mt-2 line-clamp-2">{app.cover_letter}</p>
                    )}

                    {/* Test assignments */}
                    {app.test_assignments && app.test_assignments.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Tests</p>
                        {app.test_assignments.map((ta) => (
                          <div key={ta.id} className="flex items-center gap-2 text-sm">
                            <Badge variant="outline" className="text-xs">{ta.test?.type?.toUpperCase()}</Badge>
                            <span>{ta.test?.title}</span>
                            <Badge variant="secondary" className="text-xs">{ta.status}</Badge>
                            {ta.score !== null && <span className="text-xs text-zinc-500">Score: {ta.score}/{ta.max_score}</span>}
                            {ta.status === 'pending' && (
                              <Button size="sm" variant="default" className="h-6 text-xs ml-2" asChild>
                                <Link to={`/test/${ta.id}`}>Take Test</Link>
                              </Button>
                            )}
                            {ta.status === 'in_progress' && (
                              <Button size="sm" variant="default" className="h-6 text-xs ml-2" asChild>
                                <Link to={`/test/${ta.id}`}>Continue Test</Link>
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Interviews */}
                    {app.interviews && app.interviews.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Interviews</p>
                        {app.interviews.map((int) => (
                          <div key={int.id} className="flex items-center gap-2 text-sm">
                            <Badge variant="outline" className="text-xs">{int.status}</Badge>
                            <span>{new Date(int.scheduled_at).toLocaleString()}</span>
                            {int.meeting_link && (
                              <a href={int.meeting_link} target="_blank" rel="noopener" className="text-blue-600 hover:underline text-xs">Join</a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
