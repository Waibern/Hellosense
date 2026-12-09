import React, { useState } from 'react';
import {
  Check,
  Languages,
  Plus,
  Trash2,
  TvMinimalPlay,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAttendance } from '@/context/AttendanceContext';
import { useLanguage } from '@/context/LanguageContext';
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
import { type AppLanguage, formatGenderLabel, formatStaffRoleLabel } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { StaffRole, UserGender } from '@/types/attendance';

const STAFF_ROLES: StaffRole[] = [
  'Admin',
  'Coordinator',
  'Homeroom Teacher',
  'Gate Officer',
];

const LANGUAGE_OPTIONS: Array<{ id: AppLanguage; label: string; nativeLabel: string }> = [
  { id: 'en', label: 'English', nativeLabel: 'EN' },
  { id: 'id', label: 'Bahasa Indonesia', nativeLabel: 'ID' },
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
  const { language, setLanguage, tr } = useLanguage();

  const [addingStaff, setAddingStaff] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('Coordinator');
  const [gender, setGender] = useState<UserGender>('Female');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLanguageChange = (next: AppLanguage) => {
    if (next === language) return;
    setLanguage(next);
    toast.success(
      next === 'id' ? 'Bahasa diubah ke Bahasa Indonesia' : 'Language switched to English'
    );
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    if (!cleanName || !cleanEmail) {
      setErrorMsg(tr('Please enter both name and email.', 'Masukkan nama dan email.'));
      return;
    }
    if (cleanPassword.length < 6) {
      setErrorMsg(
        tr('Password must be at least 6 characters.', 'Kata sandi minimal 6 karakter.')
      );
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
      title={tr('Settings', 'Pengaturan')}
      description={tr(
        'Manage staff accounts, language, and workspace preferences.',
        'Kelola akun staf, bahasa, dan preferensi ruang kerja.'
      )}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-secondary/40 px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Languages className="size-4" />
              </span>
              <div>
                <h3 className="text-[13px] font-semibold text-foreground">
                  {tr('Language', 'Bahasa')}
                </h3>
                <p className="text-[11.5px] text-muted-foreground">
                  {tr('Switch dashboard interface language', 'Pilih bahasa tampilan dashboard')}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label={tr('Select dashboard language', 'Pilih bahasa dashboard')}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleLanguageChange(opt.id)}
                    className={cn(
                      'apple-press inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors',
                      selected
                        ? 'bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(45,115,219,0.25)]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className="text-[10px] font-semibold opacity-80">{opt.nativeLabel}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <Separator />

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-foreground">
                {tr('Staff Accounts', 'Akun Staf')}
              </h3>
              <p className="text-[11.5px] text-muted-foreground">
                {tr(
                  'Provision or remove staff accounts in Supabase Auth.',
                  'Tambah atau hapus akun staf di Supabase Auth.'
                )}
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
              {addingStaff ? tr('Cancel', 'Batal') : tr('New Staff', 'Tambah Staf')}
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
                    {tr('Full Name', 'Nama Lengkap')}
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tr('e.g. Clara Lin', 'cth. Clara Lin')}
                    autoFocus
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    {tr('Role', 'Peran')}
                  </label>
                  <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
                    <SelectTrigger aria-label={tr('Staff role', 'Peran staf')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {STAFF_ROLES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {formatStaffRoleLabel(language, r)}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    {tr('Gender', 'Jenis Kelamin')}
                  </label>
                  <Select value={gender} onValueChange={(v) => setGender(v as UserGender)}>
                    <SelectTrigger aria-label={tr('Staff gender', 'Jenis kelamin staf')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="Female">
                          {formatGenderLabel(language, 'Female')}
                        </SelectItem>
                        <SelectItem value="Male">
                          {formatGenderLabel(language, 'Male')}
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    {tr('School Email', 'Email Sekolah')}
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
                    {tr('Initial Password', 'Kata Sandi Awal')}
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tr('Min 6 characters', 'Min. 6 karakter')}
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-[11.5px] font-medium text-destructive">{errorMsg}</p>
              )}

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={submitting}>
                  <Plus className="size-3.5" />
                  {submitting
                    ? tr('Creating...', 'Membuat...')
                    : tr('Create Staff', 'Buat Akun Staf')}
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
                            {formatStaffRoleLabel(language, member.role)}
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
                          {tr('Signed In', 'Sedang Masuk')}
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={tr(`Remove ${member.name}`, `Hapus ${member.name}`)}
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
              <span className="text-muted-foreground">
                {tr('Bell Late Cutoff', 'Batas Terlambat Bel')}
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatBellCutoffLabel(bellSchedule)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-[14px] border border-border bg-secondary/40 px-3.5 py-2.5 text-[12.5px]">
              <span className="text-muted-foreground">
                {tr('Auto-Alpha Cutoff', 'Batas Auto-Alpha')}
              </span>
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
              {tr('Manage Classes', 'Kelola Kelas')}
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
              {tr('Launch QR Kiosk Display', 'Buka Layar QR Gerbang')}
            </Button>
          </div>
        </section>
      </div>
    </DialogShell>
  );
};
