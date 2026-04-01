export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'hr' | 'candidate';
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  profile?: CandidateProfile;
}

export interface CandidateProfile {
  id: string;
  user_id: string;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  skills: string[];
  experience_years: number;
  education: string | null;
  resume_url: string | null;
  linkedin_url: string | null;
  summary: string | null;
  user?: User;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  requirements: string | null;
  department: string | null;
  location: string | null;
  employment_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  salary_min: number | null;
  salary_max: number | null;
  status: 'draft' | 'open' | 'closed';
  deadline: string | null;
  created_by: string;
  creator?: User;
  tests?: Test[];
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  candidate_id: string;
  job_id: string;
  status: 'applied' | 'screening' | 'testing' | 'interview' | 'offered' | 'hired' | 'rejected';
  cover_letter: string | null;
  notes: string | null;
  candidate?: User;
  job?: Job;
  test_assignments?: TestAssignment[];
  interviews?: InterviewSchedule[];
  created_at: string;
  updated_at: string;
}

export interface Test {
  id: string;
  job_id: string | null;
  title: string;
  description: string | null;
  type: 'mcq' | 'essay' | 'coding' | 'psychotest';
  duration_minutes: number;
  total_points: number;
  passing_score: number;
  is_active: boolean;
  randomize_questions: boolean;
  created_by: string;
  questions?: TestQuestion[];
  job?: Job;
  creator?: User;
  created_at: string;
}

export interface TestQuestion {
  id: string;
  test_id: string;
  question_text: string;
  question_type: 'mcq' | 'essay' | 'coding' | 'psychotest';
  options: McqOption[] | null;
  correct_answer: string | null;
  points: number;
  order_index: number;
  code_template: string | null;
  code_language: string | null;
  test_cases: TestCase[] | null;
}

export interface McqOption {
  label: string;
  text: string;
  is_correct?: boolean;
}

export interface TestCase {
  input: string;
  expected_output: string;
}

export interface TestAssignment {
  id: string;
  application_id: string;
  test_id: string;
  status: 'pending' | 'in_progress' | 'completed' | 'expired' | 'graded';
  started_at: string | null;
  completed_at: string | null;
  score: number | null;
  max_score: number | null;
  tab_switches: number;
  is_flagged: boolean;
  test?: Test;
  application?: Application;
  answers?: TestAnswer[];
}

export interface TestAnswer {
  id: string;
  assignment_id: string;
  question_id: string;
  answer_text: string | null;
  selected_option: string | null;
  code_submission: string | null;
  is_correct: boolean | null;
  score: number | null;
  graded_by: string | null;
  feedback: string | null;
  question?: TestQuestion;
}

export interface InterviewSchedule {
  id: string;
  application_id: string;
  scheduled_at: string;
  duration_minutes: number;
  location: string | null;
  meeting_link: string | null;
  interviewer_id: string | null;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  feedback: string | null;
  rating: number | null;
  application?: Application;
  interviewer?: User;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  link: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  user?: User;
  created_at: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface DashboardStats {
  totalCandidates: number;
  totalJobs: number;
  totalApplications: number;
  openJobs: number;
  applicationsByStatus: { status: string; count: string }[];
}

export interface CandidateRanking {
  application_id: string;
  candidate: User;
  job: Job;
  status: string;
  total_score: number;
  max_score: number;
  percentage: number;
  tests_completed: number;
  tests_total: number;
  flagged: boolean;
}
