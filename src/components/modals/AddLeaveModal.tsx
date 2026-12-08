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

function getTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatRangeLabel(startDate: string, endDate: string): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: '2-digit',
    }).format(new Date(Date.UTC(y, (m || 1) - 1, d || 1)));
  };
  return startDate === endDate ? fmt(startDate) : `${fmt(startDate)} – ${fmt(endDate)}`;
}

function computeSpanDays(startDate: string, endDate: string): number {
  const s = Date.parse(startDate);
  const e = Date.parse(endDate);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.max(1, Math.round((e - s) / 86400000) + 1);
}

export const AddLeaveModal: React.FC = () => {
  const {
    addLeaveModalOpen,
    setAddLeaveModalOpen,
    addLeaveStudentId,
    students,
    addLeaveRequest,
  } = useAttendance();

  const [studentId, setStudentId] = useState<string>('');
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Sick Leave');
  const [startDate, setStartDate] = useState<string>(() => getTodayIso());
  const [endDate, setEndDate] = useState<string>(() => getTodayIso());
  const [halfDay, setHalfDay] = useState(false);
  const [reason, setReason] = useState('');
  const [autoApprove, setAutoApprove] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (addLeaveModalOpen) {
      const today = getTodayIso();
      setStudentId(addLeaveStudentId ?? students[0]?.id ?? '');
      setLeaveType('Sick Leave');
      setStartDate(today);
      setEndDate(today);
      setHalfDay(false);
      setReason('');
      setAutoApprove(true);
    }
    // Intentionally omit `students` so realtime refreshes never wipe active form drafts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addLeaveModalOpen, addLeaveStudentId]);

  const effectiveEnd = endDate >= startDate ? endDate : startDate;
  const computedDays =
    halfDay && startDate === effectiveEnd ? 0.5 : computeSpanDays(startDate, effectiveEnd);
  const computedLabel =
    halfDay && startDate === effectiveEnd
      ? `${formatRangeLabel(startDate, effectiveEnd)} (Half-Day)`
      : formatRangeLabel(startDate, effectiveEnd);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    setSubmitting(true);
    try {
      const ok = await addLeaveRequest({
        studentId,
        leaveType,
        startDate,
        endDate: effectiveEnd,
        dateRange: computedLabel,
        days: computedDays,
        reason: reason.trim() || 'Parent-notified absence logged by teacher',
        autoApprove,
      });
      if (ok) {
        setAddLeaveModalOpen(false);
      }
    } finally {
      setSubmitting(false);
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
                onValueChange={(v) => {
                  const next = v as LeaveRequest['leaveType'];
                  setLeaveType(next);
                  setHalfDay(next === 'Half-Day Pass');
                }}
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
              <FieldLabel>Computed Duration</FieldLabel>
              <div className="flex h-9 items-center justify-between rounded-[12px] border border-border bg-secondary/50 px-3 text-[12.5px] font-medium text-foreground">
                <span>{computedLabel}</span>
                <span className="tabular-nums text-muted-foreground">
                  {computedDays} {computedDays === 1 ? 'day' : 'days'}
                </span>
              </div>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="leave-start-date">Start Date</FieldLabel>
              <Input
                id="leave-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  if (endDate < next) setEndDate(next);
                }}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="leave-end-date">End Date</FieldLabel>
              <Input
                id="leave-end-date"
                type="date"
                min={startDate}
                value={effectiveEnd}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </Field>
          </div>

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
            <Button type="submit" disabled={submitting || !studentId}>
              {submitting ? 'Saving...' : 'Save Leave Notice'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </DialogShell>
  );
};
