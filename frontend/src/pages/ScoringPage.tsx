import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Eye, AlertTriangle } from 'lucide-react';
import type { TestAssignment, TestAnswer } from '@/types';
import toast from 'react-hot-toast';

export default function ScoringPage() {
  const [assignments, setAssignments] = useState<TestAssignment[]>([]);
  const [pending, setPending] = useState<TestAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<TestAssignment | null>(null);
  const [grading, setGrading] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get('/scoring/dashboard'),
      api.get('/scoring/pending'),
    ]).then(([dashRes, pendRes]) => {
      setAssignments(dashRes.data.assignments);
      setPending(pendRes.data.assignments);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const openGrading = async (assignmentId: string) => {
    try {
      const { data } = await api.get(`/scoring/assignments/${assignmentId}`);
      setSelectedAssignment(data.assignment);
    } catch { toast.error('Failed to load assignment'); }
  };

  const handleGradeAnswer = async (answerId: string, score: number, feedback: string) => {
    setGrading(true);
    try {
      await api.put(`/scoring/answers/${answerId}`, { score, feedback });
      toast.success('Answer graded!');
      if (selectedAssignment) {
        const { data } = await api.get(`/scoring/assignments/${selectedAssignment.id}`);
        setSelectedAssignment(data.assignment);
      }
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to grade');
    } finally { setGrading(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Scoring Dashboard</h1>
        <p className="text-zinc-500">Review and grade test submissions</p>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending Grading ({pending.length})</TabsTrigger>
          <TabsTrigger value="all">All Submissions ({assignments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Test</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Flags</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.application?.candidate?.first_name} {a.application?.candidate?.last_name}</TableCell>
                      <TableCell>{a.test?.title}</TableCell>
                      <TableCell>{a.application?.job?.title}</TableCell>
                      <TableCell><Badge variant="outline">{a.test?.type?.toUpperCase()}</Badge></TableCell>
                      <TableCell>
                        {a.is_flagged && <Badge variant="destructive" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />Flagged</Badge>}
                        {a.tab_switches > 0 && <span className="text-xs text-zinc-500 ml-1">{a.tab_switches} switches</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" onClick={() => openGrading(a.id)}><Eye className="h-4 w-4 mr-1" />Grade</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {pending.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-zinc-500">No pending submissions.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Test</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Flags</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.application?.candidate?.first_name} {a.application?.candidate?.last_name}</TableCell>
                      <TableCell>{a.test?.title}</TableCell>
                      <TableCell>
                        {a.score !== null ? `${a.score}/${a.max_score}` : '-'}
                        {a.score !== null && a.max_score && (
                          <span className="text-xs text-zinc-500 ml-1">({Math.round((a.score / a.max_score) * 100)}%)</span>
                        )}
                      </TableCell>
                      <TableCell><Badge variant="outline">{a.status}</Badge></TableCell>
                      <TableCell>{a.is_flagged && <Badge variant="destructive" className="text-xs">Flagged</Badge>}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => openGrading(a.id)}><Eye className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Grading Dialog */}
      <Dialog open={!!selectedAssignment} onOpenChange={(open) => { if (!open) setSelectedAssignment(null); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Grade: {selectedAssignment?.test?.title} - {selectedAssignment?.application?.candidate?.first_name} {selectedAssignment?.application?.candidate?.last_name}
            </DialogTitle>
          </DialogHeader>
          {selectedAssignment && (
            <div className="space-y-4 mt-4">
              {selectedAssignment.is_flagged && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  This submission is flagged ({selectedAssignment.tab_switches} tab switches detected)
                </div>
              )}
              {selectedAssignment.answers?.map((answer, i) => (
                <GradeAnswerCard key={answer.id} answer={answer} index={i} onGrade={handleGradeAnswer} grading={grading} />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GradeAnswerCard({ answer, index, onGrade, grading }: { answer: TestAnswer; index: number; onGrade: (id: string, score: number, feedback: string) => void; grading: boolean }) {
  const [score, setScore] = useState(answer.score?.toString() || '');
  const [feedback, setFeedback] = useState(answer.feedback || '');

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <p className="font-medium text-sm text-zinc-500">Question {index + 1} ({answer.question?.points} pts)</p>
            <p className="mt-1">{answer.question?.question_text}</p>
          </div>
          {answer.score !== null && <Badge className="bg-green-100 text-green-800">Graded: {answer.score}</Badge>}
        </div>
        <div className="p-3 bg-zinc-50 rounded-lg">
          <p className="text-xs font-medium text-zinc-500 mb-1">Answer:</p>
          <p className="text-sm whitespace-pre-wrap">
            {answer.selected_option || answer.answer_text || answer.code_submission || 'No answer provided'}
          </p>
        </div>
        {answer.question?.correct_answer && (
          <div className="p-3 bg-green-50 rounded-lg">
            <p className="text-xs font-medium text-green-600 mb-1">Expected Answer:</p>
            <p className="text-sm">{answer.question.correct_answer}</p>
          </div>
        )}
        <div className="flex gap-3 items-end">
          <div className="space-y-1 w-24">
            <Label className="text-xs">Score</Label>
            <Input type="number" min="0" max={answer.question?.points || 100} value={score} onChange={(e) => setScore(e.target.value)} />
          </div>
          <div className="space-y-1 flex-1">
            <Label className="text-xs">Feedback</Label>
            <Input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Optional feedback..." />
          </div>
          <Button size="sm" onClick={() => onGrade(answer.id, parseFloat(score), feedback)} disabled={grading || !score}>
            {grading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Grade'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
