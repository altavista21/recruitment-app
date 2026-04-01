import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, AlertTriangle, ChevronLeft, ChevronRight, Send, Loader2 } from 'lucide-react';
import type { TestAssignment, TestQuestion, TestAnswer } from '@/types';
import toast from 'react-hot-toast';

export default function TakeTestPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<TestAssignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selected_option?: string; answer_text?: string; code_submission?: string }>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [started, setStarted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchAssignment = useCallback(async () => {
    try {
      const { data } = await api.get(`/tests/assignments/${id}`);
      setAssignment(data.assignment);
      if (data.assignment.status === 'in_progress') {
        setStarted(true);
        const startTime = new Date(data.assignment.started_at).getTime();
        const duration = data.assignment.test.duration_minutes * 60 * 1000;
        const remaining = Math.max(0, Math.floor((startTime + duration - Date.now()) / 1000));
        setTimeLeft(remaining);
      }
      if (data.assignment.answers) {
        const existingAnswers: Record<string, { selected_option?: string; answer_text?: string; code_submission?: string }> = {};
        data.assignment.answers.forEach((a: TestAnswer) => {
          existingAnswers[a.question_id] = {
            selected_option: a.selected_option || undefined,
            answer_text: a.answer_text || undefined,
            code_submission: a.code_submission || undefined,
          };
        });
        setAnswers(existingAnswers);
      }
    } catch (err: any) {
      toast.error('Failed to load test');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAssignment(); }, [fetchAssignment]);

  useEffect(() => {
    if (!started || timeLeft <= 0) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [started]);

  // Anti-cheat: detect tab switching
  useEffect(() => {
    if (!started) return;
    const handleVisibility = () => {
      if (document.hidden) {
        setTabSwitches((prev) => {
          const newCount = prev + 1;
          api.post(`/tests/assignments/${id}/tab-switch`).catch(() => {});
          if (newCount >= 3) {
            toast.error('Warning: Too many tab switches detected!');
          } else {
            toast('Warning: Tab switching is being monitored!', { icon: '⚠️' });
          }
          return newCount;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [started, id]);

  // Anti-cheat: disable copy-paste
  useEffect(() => {
    if (!started) return;
    const preventCopy = (e: Event) => { e.preventDefault(); toast('Copy/paste is disabled during the test.', { icon: '🚫' }); };
    document.addEventListener('copy', preventCopy);
    document.addEventListener('paste', preventCopy);
    document.addEventListener('cut', preventCopy);
    return () => {
      document.removeEventListener('copy', preventCopy);
      document.removeEventListener('paste', preventCopy);
      document.removeEventListener('cut', preventCopy);
    };
  }, [started]);

  const handleStartTest = async () => {
    try {
      await api.post(`/tests/assignments/${id}/start`);
      setStarted(true);
      if (assignment?.test) {
        setTimeLeft(assignment.test.duration_minutes * 60);
      }
      await fetchAssignment();
      toast.success('Test started!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to start test');
    }
  };

  const handleSaveAnswer = async (questionId: string) => {
    const answer = answers[questionId];
    if (!answer) return;
    try {
      await api.post(`/tests/assignments/${id}/answer`, {
        question_id: questionId,
        ...answer,
      });
    } catch {
      // Silently fail, answer will be saved on submit
    }
  };

  const handleSubmitTest = async () => {
    setSubmitting(true);
    try {
      // Save all answers first
      const questions = assignment?.test?.questions || [];
      for (const q of questions) {
        if (answers[q.id]) {
          await api.post(`/tests/assignments/${id}/answer`, {
            question_id: q.id,
            ...answers[q.id],
          });
        }
      }
      await api.post(`/tests/assignments/${id}/submit`, { tab_switches: tabSwitches });
      toast.success('Test submitted!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit test');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!assignment) return <div className="text-center py-20 text-zinc-500">Test not found.</div>;
  if (['completed', 'graded', 'expired'].includes(assignment.status)) {
    return (
      <div className="max-w-xl mx-auto text-center py-20">
        <h2 className="text-xl font-bold mb-2">Test {assignment.status === 'expired' ? 'Expired' : 'Completed'}</h2>
        {assignment.score !== null && <p className="text-zinc-600">Score: {assignment.score}/{assignment.max_score}</p>}
        <Button className="mt-4" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
      </div>
    );
  }

  const questions: TestQuestion[] = assignment.test?.questions || [];
  const currentQuestion = questions[currentIndex];

  if (!started) {
    return (
      <div className="max-w-xl mx-auto space-y-6 py-10">
        <Card>
          <CardHeader>
            <CardTitle>{assignment.test?.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-zinc-600">{assignment.test?.description}</p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-zinc-50 rounded-lg">
                <p className="font-medium">Type</p>
                <p className="text-zinc-600 uppercase">{assignment.test?.type}</p>
              </div>
              <div className="p-3 bg-zinc-50 rounded-lg">
                <p className="font-medium">Duration</p>
                <p className="text-zinc-600">{assignment.test?.duration_minutes} minutes</p>
              </div>
              <div className="p-3 bg-zinc-50 rounded-lg">
                <p className="font-medium">Questions</p>
                <p className="text-zinc-600">{questions.length}</p>
              </div>
              <div className="p-3 bg-zinc-50 rounded-lg">
                <p className="font-medium">Total Points</p>
                <p className="text-zinc-600">{assignment.test?.total_points}</p>
              </div>
            </div>
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Once started, you cannot pause the test. Tab switching and copy/paste are monitored.
              </AlertDescription>
            </Alert>
            <Button onClick={handleStartTest} className="w-full" size="lg">Start Test</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Timer bar */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm p-3 rounded-lg flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="font-bold text-lg">{assignment.test?.title}</h2>
          <Badge variant="outline">Q {currentIndex + 1} / {questions.length}</Badge>
        </div>
        <div className="flex items-center gap-4">
          {tabSwitches > 0 && (
            <Badge variant="destructive" className="text-xs">
              <AlertTriangle className="h-3 w-3 mr-1" />
              {tabSwitches} tab switch{tabSwitches > 1 ? 'es' : ''}
            </Badge>
          )}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-lg font-bold ${timeLeft < 60 ? 'bg-red-100 text-red-700 animate-pulse' : timeLeft < 300 ? 'bg-yellow-100 text-yellow-700' : 'bg-zinc-100 text-zinc-700'}`}>
            <Clock className="h-5 w-5" />
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {/* Progress */}
      <Progress value={((currentIndex + 1) / questions.length) * 100} className="h-2" />

      {/* Question */}
      {currentQuestion && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <CardTitle className="text-lg">Question {currentIndex + 1}</CardTitle>
              <Badge variant="outline">{currentQuestion.points} pts</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-zinc-800 whitespace-pre-wrap">{currentQuestion.question_text}</p>

            {/* MCQ Options */}
            {currentQuestion.question_type === 'mcq' && currentQuestion.options && (
              <div className="space-y-2">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => {
                      const newAnswers = { ...answers, [currentQuestion.id]: { ...answers[currentQuestion.id], selected_option: opt.label } };
                      setAnswers(newAnswers);
                      handleSaveAnswer(currentQuestion.id);
                    }}
                    className={`w-full text-left p-3 rounded-lg border-2 transition-all ${answers[currentQuestion.id]?.selected_option === opt.label ? 'border-blue-500 bg-blue-50' : 'border-zinc-200 hover:border-zinc-300'}`}
                  >
                    <span className="font-medium mr-2">{opt.label}.</span> {opt.text}
                  </button>
                ))}
              </div>
            )}

            {/* Essay */}
            {(currentQuestion.question_type === 'essay' || currentQuestion.question_type === 'psychotest') && (
              <Textarea
                value={answers[currentQuestion.id]?.answer_text || ''}
                onChange={(e) => setAnswers({ ...answers, [currentQuestion.id]: { ...answers[currentQuestion.id], answer_text: e.target.value } })}
                onBlur={() => handleSaveAnswer(currentQuestion.id)}
                placeholder="Write your answer here..."
                rows={8}
              />
            )}

            {/* Coding */}
            {currentQuestion.question_type === 'coding' && (
              <div className="space-y-2">
                {currentQuestion.code_template && (
                  <div className="p-3 bg-zinc-900 text-zinc-100 rounded-lg text-sm font-mono whitespace-pre-wrap">
                    {currentQuestion.code_template}
                  </div>
                )}
                <Textarea
                  value={answers[currentQuestion.id]?.code_submission || ''}
                  onChange={(e) => setAnswers({ ...answers, [currentQuestion.id]: { ...answers[currentQuestion.id], code_submission: e.target.value } })}
                  onBlur={() => handleSaveAnswer(currentQuestion.id)}
                  placeholder="Write your code here..."
                  rows={12}
                  className="font-mono text-sm"
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-1" /> Previous
        </Button>

        {/* Question dots */}
        <div className="flex gap-1 flex-wrap justify-center max-w-md">
          {questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentIndex(i)}
              className={`w-8 h-8 rounded-full text-xs font-medium transition-colors ${i === currentIndex ? 'bg-blue-600 text-white' : answers[q.id] ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-zinc-100 text-zinc-600 border border-zinc-200'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {currentIndex < questions.length - 1 ? (
          <Button onClick={() => setCurrentIndex(currentIndex + 1)}>
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button onClick={handleSubmitTest} disabled={submitting} className="bg-green-600 hover:bg-green-700">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Submit Test
          </Button>
        )}
      </div>
    </div>
  );
}
