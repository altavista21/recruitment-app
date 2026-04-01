import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Loader2, ClipboardList } from 'lucide-react';
import type { Application, Job, Test } from '@/types';
import toast from 'react-hot-toast';

const statusColors: Record<string, string> = {
  applied: 'bg-blue-100 text-blue-800', screening: 'bg-yellow-100 text-yellow-800',
  testing: 'bg-purple-100 text-purple-800', interview: 'bg-indigo-100 text-indigo-800',
  offered: 'bg-green-100 text-green-800', hired: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function JobApplicantsPage() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [selectedTestId, setSelectedTestId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get(`/jobs/${id}`),
      api.get(`/jobs/${id}/applicants`, { params: { limit: 100 } }),
      api.get('/tests'),
    ]).then(([jobRes, appRes, testRes]) => {
      setJob(jobRes.data.job);
      setApplications(appRes.data.applications);
      setTests(testRes.data.tests);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleAssignTest = async () => {
    setAssigning(true);
    try {
      await api.post('/tests/assign', { application_id: selectedAppId, test_id: selectedTestId });
      toast.success('Test assigned!');
      setAssignDialogOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to assign test');
    } finally { setAssigning(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild><Link to="/manage-jobs"><ArrowLeft className="h-4 w-4 mr-1" />Back</Link></Button>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Applicants: {job?.title}</h1>
          <p className="text-zinc-500">{applications.length} applicants</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead>Experience</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium">{app.candidate?.first_name} {app.candidate?.last_name}</TableCell>
                  <TableCell>{app.candidate?.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {app.candidate?.profile?.skills?.slice(0, 2).map((s) => (
                        <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{app.candidate?.profile?.experience_years || 0} yrs</TableCell>
                  <TableCell><Badge className={statusColors[app.status]}>{app.status}</Badge></TableCell>
                  <TableCell>{new Date(app.created_at).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => {
                      setSelectedAppId(app.id);
                      setAssignDialogOpen(true);
                    }}>
                      <ClipboardList className="h-4 w-4 mr-1" />Assign Test
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {applications.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-zinc-500">No applicants yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Test</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Select Test</Label>
              <Select value={selectedTestId} onValueChange={setSelectedTestId}>
                <SelectTrigger><SelectValue placeholder="Choose a test" /></SelectTrigger>
                <SelectContent>
                  {tests.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.title} ({t.type.toUpperCase()} - {t.duration_minutes}min)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAssignTest} disabled={assigning || !selectedTestId}>
                {assigning ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Assign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
