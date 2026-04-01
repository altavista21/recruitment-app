import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import type { AuditLog } from '@/types';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState('all');

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = { limit: '100' };
    if (filterAction !== 'all') params.action = filterAction;
    api.get('/admin/audit-logs', { params })
      .then(({ data }) => setLogs(data.logs))
      .finally(() => setLoading(false));
  }, [filterAction]);

  const actionColors: Record<string, string> = {
    LOGIN: 'bg-blue-100 text-blue-800', LOGOUT: 'bg-zinc-100 text-zinc-800',
    REGISTER: 'bg-green-100 text-green-800', JOB_CREATED: 'bg-purple-100 text-purple-800',
    JOB_UPDATED: 'bg-yellow-100 text-yellow-800', JOB_DELETED: 'bg-red-100 text-red-800',
    APPLICATION_SUBMITTED: 'bg-blue-100 text-blue-800', APPLICATION_STATUS_UPDATED: 'bg-indigo-100 text-indigo-800',
    TEST_SUBMITTED: 'bg-green-100 text-green-800', TEST_ASSIGNED: 'bg-purple-100 text-purple-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Audit Logs</h1>
          <p className="text-zinc-500">Track all system activities</p>
        </div>
        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="LOGIN">Login</SelectItem>
            <SelectItem value="REGISTER">Register</SelectItem>
            <SelectItem value="JOB_CREATED">Job Created</SelectItem>
            <SelectItem value="JOB_UPDATED">Job Updated</SelectItem>
            <SelectItem value="APPLICATION_SUBMITTED">Application Submitted</SelectItem>
            <SelectItem value="APPLICATION_STATUS_UPDATED">Status Updated</SelectItem>
            <SelectItem value="TEST_SUBMITTED">Test Submitted</SelectItem>
            <SelectItem value="TEST_ASSIGNED">Test Assigned</SelectItem>
            <SelectItem value="INTERVIEW_SCHEDULED">Interview Scheduled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm">{new Date(log.created_at).toLocaleString()}</TableCell>
                    <TableCell className="text-sm">{log.user ? `${log.user.first_name} ${log.user.last_name}` : '-'}</TableCell>
                    <TableCell><Badge className={actionColors[log.action] || 'bg-zinc-100 text-zinc-800'}>{log.action}</Badge></TableCell>
                    <TableCell className="text-sm text-zinc-500">{log.resource_type || '-'}</TableCell>
                    <TableCell className="text-sm text-zinc-500 font-mono">{log.ip_address || '-'}</TableCell>
                    <TableCell className="text-sm text-zinc-500 max-w-xs truncate">
                      {log.details ? JSON.stringify(log.details).slice(0, 60) : '-'}
                    </TableCell>
                  </TableRow>
                ))}
                {logs.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-zinc-500">No logs found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
