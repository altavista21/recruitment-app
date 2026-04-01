import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, ListPlus, Loader2 } from 'lucide-react';
import type { Test, Job, McqOption } from '@/types';
import toast from 'react-hot-toast';

export default function ManageTestsPage() {
  const [tests, setTests] = useState<Test[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [questionsDialogOpen, setQuestionsDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [selectedTest, setSelectedTest] = useState<Test | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', type: 'mcq', duration_minutes: '60',
    total_points: '100', passing_score: '60', job_id: '', randomize_questions: true,
  });
  const [questionForm, setQuestionForm] = useState({
    question_text: '', points: '10', options: [
      { label: 'A', text: '', is_correct: true },
      { label: 'B', text: '', is_correct: false },
      { label: 'C', text: '', is_correct: false },
      { label: 'D', text: '', is_correct: false },
    ] as McqOption[],
    correct_answer: '', code_template: '', code_language: 'javascript',
  });

  const fetchTests = () => {
    setLoading(true);
    Promise.all([api.get('/tests'), api.get('/jobs', { params: { limit: 100 } })])
      .then(([testsRes, jobsRes]) => {
        setTests(testsRes.data.tests);
        setJobs(jobsRes.data.jobs);
      }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchTests(); }, []);

  const openCreate = () => {
    setEditingTest(null);
    setForm({ title: '', description: '', type: 'mcq', duration_minutes: '60', total_points: '100', passing_score: '60', job_id: '', randomize_questions: true });
    setDialogOpen(true);
  };

  const openEdit = (test: Test) => {
    setEditingTest(test);
    setForm({
      title: test.title, description: test.description || '', type: test.type,
      duration_minutes: test.duration_minutes.toString(), total_points: test.total_points.toString(),
      passing_score: test.passing_score.toString(), job_id: test.job_id || '',
      randomize_questions: test.randomize_questions,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form, duration_minutes: parseInt(form.duration_minutes),
        total_points: parseInt(form.total_points), passing_score: parseInt(form.passing_score),
        job_id: form.job_id || null,
      };
      if (editingTest) {
        await api.put(`/tests/${editingTest.id}`, payload);
        toast.success('Test updated!');
      } else {
        await api.post('/tests', payload);
        toast.success('Test created!');
      }
      setDialogOpen(false);
      fetchTests();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save test');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this test?')) return;
    try {
      await api.delete(`/tests/${id}`);
      toast.success('Test deleted!');
      fetchTests();
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed to delete'); }
  };

  const openQuestions = async (test: Test) => {
    try {
      const { data } = await api.get(`/tests/${test.id}`);
      setSelectedTest(data.test);
      setQuestionsDialogOpen(true);
    } catch { toast.error('Failed to load test details'); }
  };

  const addQuestion = async () => {
    if (!selectedTest) return;
    try {
      const payload: Record<string, unknown> = {
        question_text: questionForm.question_text,
        points: parseInt(questionForm.points),
        question_type: selectedTest.type,
      };
      if (selectedTest.type === 'mcq') {
        payload.options = questionForm.options;
      } else if (selectedTest.type === 'coding') {
        payload.code_template = questionForm.code_template;
        payload.code_language = questionForm.code_language;
      } else {
        payload.correct_answer = questionForm.correct_answer;
      }
      await api.post(`/tests/${selectedTest.id}/questions`, payload);
      toast.success('Question added!');
      const { data } = await api.get(`/tests/${selectedTest.id}`);
      setSelectedTest(data.test);
      setQuestionForm({
        question_text: '', points: '10',
        options: [
          { label: 'A', text: '', is_correct: true },
          { label: 'B', text: '', is_correct: false },
          { label: 'C', text: '', is_correct: false },
          { label: 'D', text: '', is_correct: false },
        ],
        correct_answer: '', code_template: '', code_language: 'javascript',
      });
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed to add question'); }
  };

  const deleteQuestion = async (questionId: string) => {
    if (!selectedTest) return;
    try {
      await api.delete(`/tests/${selectedTest.id}/questions/${questionId}`);
      toast.success('Question deleted!');
      const { data } = await api.get(`/tests/${selectedTest.id}`);
      setSelectedTest(data.test);
    } catch { toast.error('Failed to delete question'); }
  };

  const typeColors: Record<string, string> = {
    mcq: 'bg-blue-100 text-blue-800', essay: 'bg-green-100 text-green-800',
    coding: 'bg-purple-100 text-purple-800', psychotest: 'bg-yellow-100 text-yellow-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Test Management</h1>
          <p className="text-zinc-500">Create and manage assessment tests</p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Create Test</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Points</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tests.map((test) => (
                  <TableRow key={test.id}>
                    <TableCell className="font-medium">{test.title}</TableCell>
                    <TableCell><Badge className={typeColors[test.type]}>{test.type.toUpperCase()}</Badge></TableCell>
                    <TableCell>{test.duration_minutes} min</TableCell>
                    <TableCell>{test.total_points}</TableCell>
                    <TableCell>{test.job?.title || '-'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="sm" onClick={() => openQuestions(test)} title="Questions">
                          <ListPlus className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(test)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(test.id)} className="text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {tests.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-zinc-500">No tests yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingTest ? 'Edit Test' : 'Create Test'}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2"><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcq">Multiple Choice</SelectItem>
                    <SelectItem value="essay">Essay</SelectItem>
                    <SelectItem value="coding">Coding</SelectItem>
                    <SelectItem value="psychotest">Psychotest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Job (optional)</Label>
                <Select value={form.job_id} onValueChange={(v) => setForm({ ...form, job_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select job" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Duration (min)</Label><Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} /></div>
              <div className="space-y-2"><Label>Total Points</Label><Input type="number" value={form.total_points} onChange={(e) => setForm({ ...form, total_points: e.target.value })} /></div>
              <div className="space-y-2"><Label>Passing Score</Label><Input type="number" value={form.passing_score} onChange={(e) => setForm({ ...form, passing_score: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {editingTest ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Questions Dialog */}
      <Dialog open={questionsDialogOpen} onOpenChange={setQuestionsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Questions - {selectedTest?.title}</DialogTitle></DialogHeader>
          {selectedTest && (
            <div className="space-y-6 mt-4">
              {/* Existing questions */}
              {selectedTest.questions && selectedTest.questions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-medium text-zinc-700">Existing Questions ({selectedTest.questions.length})</h3>
                  {selectedTest.questions.map((q, i) => (
                    <div key={q.id} className="p-3 rounded-lg border border-zinc-200 flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium">Q{i + 1}. {q.question_text}</p>
                        <p className="text-xs text-zinc-500 mt-1">{q.points} points • {q.question_type}</p>
                        {q.options && (
                          <div className="mt-2 space-y-1">
                            {q.options.map((o) => (
                              <p key={o.label} className={`text-xs ${o.is_correct ? 'text-green-600 font-medium' : 'text-zinc-500'}`}>
                                {o.label}. {o.text} {o.is_correct ? '(correct)' : ''}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => deleteQuestion(q.id)} className="text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add question form */}
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-medium text-zinc-700">Add New Question</h3>
                <div className="space-y-2">
                  <Label>Question Text *</Label>
                  <Textarea value={questionForm.question_text} onChange={(e) => setQuestionForm({ ...questionForm, question_text: e.target.value })} rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>Points</Label>
                  <Input type="number" value={questionForm.points} onChange={(e) => setQuestionForm({ ...questionForm, points: e.target.value })} className="w-24" />
                </div>

                {selectedTest.type === 'mcq' && (
                  <div className="space-y-2">
                    <Label>Options</Label>
                    {questionForm.options.map((opt, i) => (
                      <div key={opt.label} className="flex items-center gap-2">
                        <span className="w-6 text-sm font-medium">{opt.label}.</span>
                        <Input
                          value={opt.text}
                          onChange={(e) => {
                            const newOpts = [...questionForm.options];
                            newOpts[i] = { ...newOpts[i], text: e.target.value };
                            setQuestionForm({ ...questionForm, options: newOpts });
                          }}
                          placeholder={`Option ${opt.label}`}
                          className="flex-1"
                        />
                        <label className="flex items-center gap-1 text-xs">
                          <input
                            type="radio"
                            name="correct"
                            checked={opt.is_correct}
                            onChange={() => {
                              const newOpts = questionForm.options.map((o, j) => ({ ...o, is_correct: j === i }));
                              setQuestionForm({ ...questionForm, options: newOpts });
                            }}
                          />
                          Correct
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {selectedTest.type === 'coding' && (
                  <div className="space-y-2">
                    <Label>Code Template</Label>
                    <Textarea value={questionForm.code_template} onChange={(e) => setQuestionForm({ ...questionForm, code_template: e.target.value })} rows={4} className="font-mono text-sm" />
                    <Label>Language</Label>
                    <Select value={questionForm.code_language} onValueChange={(v) => setQuestionForm({ ...questionForm, code_language: v })}>
                      <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="javascript">JavaScript</SelectItem>
                        <SelectItem value="python">Python</SelectItem>
                        <SelectItem value="java">Java</SelectItem>
                        <SelectItem value="cpp">C++</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {(selectedTest.type === 'essay' || selectedTest.type === 'psychotest') && (
                  <div className="space-y-2">
                    <Label>Expected Answer (for reference)</Label>
                    <Textarea value={questionForm.correct_answer} onChange={(e) => setQuestionForm({ ...questionForm, correct_answer: e.target.value })} rows={2} />
                  </div>
                )}

                <Button onClick={addQuestion} disabled={!questionForm.question_text.trim()}>
                  <Plus className="h-4 w-4 mr-2" />Add Question
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
