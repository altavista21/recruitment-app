import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, Clock, MapPin, Video, Plus, Loader2 } from 'lucide-react';
import type { InterviewSchedule, Application } from '@/types';
import toast from 'react-hot-toast';

export default function InterviewsPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState<InterviewSchedule[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    application_id: '', scheduled_at: '', duration_minutes: '60',
    location: '', meeting_link: '', notes: '',
  });

  const fetchData = () => {
    setLoading(true);
    const promises = [api.get('/interviews')];
    if (user?.role !== 'candidate') {
      promises.push(api.get('/applications/all', { params: { status: 'interview', limit: 100 } }));
    }
    Promise.all(promises).then(([intRes, appRes]) => {
      setInterviews(intRes.data.interviews);
      if (appRes) setApplications(appRes.data.applications);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleSchedule = async () => {
    setSaving(true);
    try {
      await api.post('/interviews', {
        ...form,
        duration_minutes: parseInt(form.duration_minutes),
      });
      toast.success('Interview scheduled!');
      setDialogOpen(false);
      setForm({ application_id: '', scheduled_at: '', duration_minutes: '60', location: '', meeting_link: '', notes: '' });
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to schedule');
    } finally { setSaving(false); }
  };

  const statusColors: Record<string, string> = {
    scheduled: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    rescheduled: 'bg-yellow-100 text-yellow-800',
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Interviews</h1>
          <p className="text-zinc-500">{user?.role === 'candidate' ? 'Your upcoming interviews' : 'Manage interview schedules'}</p>
        </div>
        {user?.role !== 'candidate' && (
          <Button onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 mr-2" />Schedule Interview</Button>
        )}
      </div>

      {interviews.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 text-zinc-500">
            <Calendar className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
            <p>No interviews scheduled.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interviews.map((interview) => (
            <Card key={interview.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-medium text-zinc-900">{interview.application?.job?.title}</h3>
                    <p className="text-sm text-zinc-500">
                      {interview.application?.candidate?.first_name} {interview.application?.candidate?.last_name}
                    </p>
                  </div>
                  <Badge className={statusColors[interview.status]}>{interview.status}</Badge>
                </div>
                <div className="space-y-2 text-sm text-zinc-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-zinc-400" />
                    {new Date(interview.scheduled_at).toLocaleDateString()} at {new Date(interview.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-zinc-400" />
                    {interview.duration_minutes} minutes
                  </div>
                  {interview.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-zinc-400" />{interview.location}
                    </div>
                  )}
                  {interview.meeting_link && (
                    <div className="flex items-center gap-2">
                      <Video className="h-4 w-4 text-zinc-400" />
                      <a href={interview.meeting_link} target="_blank" rel="noopener" className="text-blue-600 hover:underline">Join Meeting</a>
                    </div>
                  )}
                </div>
                {interview.notes && (
                  <p className="text-sm text-zinc-500 border-t pt-2">{interview.notes}</p>
                )}
                {interview.interviewer && (
                  <p className="text-xs text-zinc-400">Interviewer: {interview.interviewer.first_name} {interview.interviewer.last_name}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Interview</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Application *</Label>
              <Select value={form.application_id} onValueChange={(v) => setForm({ ...form, application_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                <SelectContent>
                  {applications.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.candidate?.first_name} {a.candidate?.last_name} - {a.job?.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date & Time *</Label>
                <Input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Duration (min)</Label>
                <Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Office, Room 3A" /></div>
            <div className="space-y-2"><Label>Meeting Link</Label><Input value={form.meeting_link} onChange={(e) => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://meet.google.com/..." /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSchedule} disabled={saving || !form.application_id || !form.scheduled_at}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Schedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
