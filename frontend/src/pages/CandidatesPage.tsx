import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Download, Loader2, Trophy, AlertTriangle } from 'lucide-react';
import type { User, CandidateRanking, Job } from '@/types';
import toast from 'react-hot-toast';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<User[]>([]);
  const [ranking, setRanking] = useState<CandidateRanking[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('all');

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/candidates', { params: { search: search || undefined, limit: 100 } }),
      api.get('/admin/candidates/ranking', { params: selectedJobId !== 'all' ? { job_id: selectedJobId } : {} }),
      api.get('/jobs', { params: { limit: 100 } }),
    ]).then(([candRes, rankRes, jobsRes]) => {
      setCandidates(candRes.data.candidates);
      setRanking(rankRes.data.ranking);
      setJobs(jobsRes.data.jobs);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [selectedJobId]);

  const handleExport = async () => {
    try {
      const params = selectedJobId !== 'all' ? { job_id: selectedJobId } : {};
      const { data } = await api.get('/admin/candidates/export', { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'candidates.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported!');
    } catch { toast.error('Failed to export'); }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Candidates</h1>
          <p className="text-zinc-500">View all candidates and rankings</p>
        </div>
        <Button variant="outline" onClick={handleExport}><Download className="h-4 w-4 mr-2" />Export CSV</Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Candidates ({candidates.length})</TabsTrigger>
          <TabsTrigger value="ranking">Ranking ({ranking.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4 space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <Input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchData()} className="pl-10" />
            </div>
            <Button onClick={fetchData}>Search</Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Skills</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Education</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.first_name} {c.last_name}</TableCell>
                      <TableCell>{c.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {c.profile?.skills?.slice(0, 3).map((s) => (
                            <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                          ))}
                          {(c.profile?.skills?.length || 0) > 3 && <Badge variant="secondary" className="text-xs">+{(c.profile?.skills?.length || 0) - 3}</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>{c.profile?.experience_years || 0} yrs</TableCell>
                      <TableCell>{c.profile?.education || '-'}</TableCell>
                      <TableCell>{new Date(c.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                  {candidates.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-zinc-500">No candidates found.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ranking" className="mt-4 space-y-4">
          <div className="flex gap-3">
            <Select value={selectedJobId} onValueChange={setSelectedJobId}>
              <SelectTrigger className="w-64"><SelectValue placeholder="Filter by job" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Jobs</SelectItem>
                {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Tests</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Flags</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ranking.map((r, i) => (
                    <TableRow key={r.application_id} className={i < 3 ? 'bg-yellow-50/50' : ''}>
                      <TableCell>
                        {i < 3 ? <Trophy className={`h-5 w-5 ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-zinc-400' : 'text-amber-700'}`} /> : i + 1}
                      </TableCell>
                      <TableCell className="font-medium">{r.candidate.first_name} {r.candidate.last_name}</TableCell>
                      <TableCell>{r.job.title}</TableCell>
                      <TableCell>
                        <span className="font-bold">{r.percentage}%</span>
                        <span className="text-xs text-zinc-500 ml-1">({r.total_score}/{r.max_score})</span>
                      </TableCell>
                      <TableCell>{r.tests_completed}/{r.tests_total}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{r.status}</Badge></TableCell>
                      <TableCell>{r.flagged && <Badge variant="destructive" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />Flagged</Badge>}</TableCell>
                    </TableRow>
                  ))}
                  {ranking.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-zinc-500">No ranking data.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
