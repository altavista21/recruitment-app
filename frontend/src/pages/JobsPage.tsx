import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Briefcase, MapPin, DollarSign, Clock, Search, Loader2 } from 'lucide-react';
import type { Job } from '@/types';
import toast from 'react-hot-toast';

export default function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [applyingTo, setApplyingTo] = useState<Job | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);

  const fetchJobs = () => {
    setLoading(true);
    api.get('/jobs', { params: { search: search || undefined, limit: 50 } })
      .then(({ data }) => setJobs(data.jobs))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchJobs(); }, []);

  const handleApply = async () => {
    if (!applyingTo) return;
    setApplying(true);
    try {
      await api.post('/applications', { job_id: applyingTo.id, cover_letter: coverLetter });
      toast.success('Application submitted!');
      setApplyingTo(null);
      setCoverLetter('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  const typeColors: Record<string, string> = {
    'full-time': 'bg-blue-100 text-blue-800',
    'part-time': 'bg-green-100 text-green-800',
    contract: 'bg-yellow-100 text-yellow-800',
    internship: 'bg-purple-100 text-purple-800',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Browse Jobs</h1>
        <p className="text-zinc-500">Find your next opportunity</p>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Search jobs by title, description, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchJobs()}
            className="pl-10"
          />
        </div>
        <Button onClick={fetchJobs}>Search</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-20 text-zinc-500">
          <Briefcase className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
          <p>No jobs found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{job.title}</CardTitle>
                    {job.department && <p className="text-sm text-zinc-500 mt-1">{job.department}</p>}
                  </div>
                  <Badge className={typeColors[job.employment_type]}>{job.employment_type}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-zinc-600 line-clamp-3 mb-4">{job.description}</p>
                <div className="flex flex-wrap gap-3 text-sm text-zinc-500 mb-4">
                  {job.location && (
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
                  )}
                  {(job.salary_min || job.salary_max) && (
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5" />
                      {job.salary_min && job.salary_max ? `${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()}` : job.salary_min ? `From ${job.salary_min.toLocaleString()}` : `Up to ${job.salary_max?.toLocaleString()}`}
                    </span>
                  )}
                  {job.deadline && (
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Due {new Date(job.deadline).toLocaleDateString()}</span>
                  )}
                </div>
                {user?.role === 'candidate' && (
                  <Dialog open={applyingTo?.id === job.id} onOpenChange={(open) => { if (!open) setApplyingTo(null); }}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="w-full" onClick={() => setApplyingTo(job)}>Apply Now</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Apply for {job.title}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 mt-4">
                        <div className="space-y-2">
                          <Label>Cover Letter (optional)</Label>
                          <Textarea
                            value={coverLetter}
                            onChange={(e) => setCoverLetter(e.target.value)}
                            placeholder="Tell us why you're a great fit..."
                            rows={5}
                          />
                        </div>
                        <Button onClick={handleApply} disabled={applying} className="w-full">
                          {applying ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                          Submit Application
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
