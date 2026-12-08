import React, { useEffect, useState } from 'react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { LeaveRequest } from '@/types/attendance';

const LEAVE_TYPES: LeaveRequest['leaveType'][] = [
  'Sick Leave',
  'Excused Leave',
  'School Activity',
  'Half-Day Pass',
];

export const AddLeaveModal: React.FC = () => {
  const {
    addLeaveModalOpen,
    setAddLeaveModalOpen,
    addLeaveStudentId,
    students,
    addLeaveRequest,
  } = useAttendance();

  const defaultTodayLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
  });
  const [studentId, setStudentId] = useState<string>(students[0]?.id ?? '');
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Sick Leave');
  const [dateRange, setDateRange] = useState(defaultTodayLabel);
  const [days, setDays] = useState('1');
  const [reason, setReason] = useState('');
  const [autoApprove, setAutoApprove] = useState(true);

  useEffect(() => {
    if (addLeaveModalOpen) {
      setStudentId(addLeaveStudentId ?? students[0]?.id ?? '');
      setLeaveType('Sick Leave');
      setDateRange(defaultTodayLabel);
      setDays('1');
      setReason('');
      setAutoApprove(true);
    }
  }, [addLeaveModalOpen, addLeaveStudentId, students, defaultTodayLabel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    const ok = await addLeaveRequest({
      studentId,
      leaveType,
      dateRange: dateRange.trim() || defaultTodayLabel,
      days: Number(days) || 1,
      reason: reason.trim() || 'Parent-notified absence logged by teacher',
      autoApprove,
    });
    if (ok) {
      setAddLeaveModalOpen(false);
    }
  };

  return (
    <DialogShell
      open={addLeaveModalOpen}
      onOpenChange={setAddLeaveModalOpen}
      title="Record Student Leave Request"
      description="Log a sick note, parent-reported excuse, or school activity pass directly."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel>Student</FieldLabel>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger aria-label="Select student for leave">
                <SelectValue placeholder="Choose student" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {students.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.name} · {st.classGroup}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel>Leave Type</FieldLabel>
              <Select
                value={leaveType}
                onValueChange={(v) => setLeaveType(v as LeaveRequest['leaveType'])}
              >
                <SelectTrigger aria-label="Select leave type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {LEAVE_TYPES.map((lt) => (
                      <SelectItem key={lt} value={lt}>
                        {lt}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="leave-days">Duration (Days)</FieldLabel>
              <Select value={days} onValueChange={setDays}>
                <SelectTrigger id="leave-days" aria-label="Leave days">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="0.5">0.5 day (Half-Day)</SelectItem>
                    <SelectItem value="1">1 day</SelectItem>
                    <SelectItem value="2">2 days</SelectItem>
                    <SelectItem value="3">3 days</SelectItem>
                    <SelectItem value="5">5 days</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="leave-date-range">Date / Range Label</FieldLabel>
            <Input
              id="leave-date-range"
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              placeholder="e.g. Dec 07 or Dec 07 – Dec 08"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="leave-reason">Reason / Parent Note</FieldLabel>
            <Textarea
              id="leave-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Parent called · doctor appointment"
              rows={3}
            />
          </Field>

          <div className="flex items-center justify-between gap-3 rounded-[16px] border border-border bg-secondary/60 px-3.5 py-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-[12.5px] font-medium text-foreground">
                Auto-approve &amp; sync attendance
              </span>
              <FieldDescription>
                Immediately marks the student as Sick Leave / Excused instead of Pending.
              </FieldDescription>
            </div>
            <Switch
              checked={autoApprove}
              onCheckedChange={setAutoApprove}
              aria-label="Auto approve leave"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddLeaveModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Leave Notice</Button>
          </div>
        </FieldGroup>
      </form>
    </DialogShell>
  );
};
