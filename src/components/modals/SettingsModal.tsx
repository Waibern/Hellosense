import React, { useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  TvMinimalPlay,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { PortraitAvatar } from '@/components/ui/PortraitAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { formatAlphaCutoffLabel, formatBellCutoffLabel } from '@/lib/attendanceMetrics';
import { cn } from '@/lib/utils';
import { StaffRole, UserGender } from '@/types/attendance';

const STAFF_ROLES: StaffRole[] = [
  'Admin',
  'Coordinator',
  'Homeroom Teacher',
  'Gate Officer',
];

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onOpenChange,
}) => {
  const {
    staff,
    activeStaff,
    addStaff,
    removeStaff,
    bellSchedule,
    setManageClassesModalOpen,
    setKioskOpen,
  } = useAttendance();

  const [addingStaff, setAddingStaff] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('Coordinator');
  const [gender, setGender] = useState<UserGender>('Female');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    if (!cleanName || !cleanEmail) {
      setErrorMsg('Please enter both name and email.');
      return;
    }
    if (cleanPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await addStaff({
        name: cleanName,
        email: cleanEmail,
        role,
        gender,
        password: cleanPassword,
      });
      if (!created) return;

      setName('');
      setEmail('');
      setPassword('');
      setRole('Coordinator');
      setGender('Female');
      setAddingStaff(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setAddingStaff(false);
          setErrorMsg(null);
        }
        onOpenChange(next);
      }}
      title="Settings"
      description="Manage staff accounts and workspace preferences."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-foreground">
                Staff Accounts
              </h3>
              <p className="text-[11.5px] text-muted-foreground">
                Provision or remove staff accounts in Supabase Auth.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant={addingStaff ? 'secondary' : 'default'}
              onClick={() => {
                setAddingStaff((v) => !v);
                setErrorMsg(null);
              }}
            >
              <UserPlus className="size-3.5" />
              {addingStaff ? 'Cancel' : 'New Staff'}
            </Button>
          </div>

          {addingStaff && (
            <form
              onSubmit={handleCreateStaff}
              className="space-y-3 rounded-[16px] border border-border bg-secondary/45 p-3.5"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Full Name
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Clara Lin"
                    autoFocus
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Role
                  </label>
                  <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
                    <SelectTrigger aria-label="Staff role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {STAFF_ROLES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Gender
                  </label>
                  <Select value={gender} onValueChange={(v) => setGender(v as UserGender)}>
                    <SelectTrigger aria-label="Staff gender">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Male">Male</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    School Email
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="clara.lin@school.edu"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Initial Password
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-[11.5px] font-medium text-destructive">{errorMsg}</p>
              )}

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={submitting}>
                  <Plus className="size-3.5" />
                  {submitting ? 'Creating...' : 'Create Staff'}
                </Button>
              </div>
            </form>
          )}

          <ScrollArea className="max-h-[200px] pr-1">
            <div className="flex flex-col gap-2">
              {staff.map((member) => {
                const isActive = member.id === activeStaff.id;
                return (
                  <div
                    key={member.id}
                    className={cn(
                      'flex items-center justify-between gap-2.5 rounded-[14px] border px-3 py-2 transition-colors',
                      isActive
                        ? 'border-primary/35 bg-[#EFF6FF]/65'
                        : 'border-border bg-card'
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                      <PortraitAvatar
                        seed={member.portraitSeed}
                        gender={member.gender}
                        name={member.name}
                        size="sm"
                        verified={isActive}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-foreground">
                            {member.name}
                          </span>
                          <Badge variant={isActive ? 'cobalt' : 'secondary'}>
                            {member.role}
                          </Badge>
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {member.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-primary shadow-2xs">
                          <Check className="size-3" />
                          Signed In
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${member.name}`}
                          onClick={() => removeStaff(member.id)}
                          className="size-7 text-muted-foreground hover:bg-[#FEF2F2] hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </section>

        <Separator />

        <section className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-[14px] border border-border bg-secondary/40 px-3.5 py-2.5 text-[12.5px]">
              <span className="text-muted-foreground">Bell Late Cutoff</span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatBellCutoffLabel(bellSchedule)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[14px] border border-border bg-secondary/40 px-3.5 py-2.5 text-[12.5px]">
              <span className="text-muted-foreground">Auto-Alpha Cutoff</span>
              <span className="font-semibold text-[#D13B38] tabular-nums">
                {formatAlphaCutoffLabel(bellSchedule)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              onClick={() => {
                onOpenChange(false);
                setManageClassesModalOpen(true);
              }}
            >
              <Users className="size-4 text-primary" />
              Manage Classes
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              onClick={() => {
                onOpenChange(false);
                setKioskOpen(true);
              }}
            >
              <TvMinimalPlay className="size-4 text-primary" />
              Launch QR Kiosk Display
            </Button>
          </div>
        </section>
      </div>
    </DialogShell>
  );
};
