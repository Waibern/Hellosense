import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import type { UserGender } from '@/types/attendance';
import { DialogShell } from '@/components/ui/DialogShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const AddEmployeeModal: React.FC = () => {
  const { addStudentModalOpen, setAddStudentModalOpen, addStudent, classes } = useAttendance();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<UserGender>('Female');
  const [classGroup, setClassGroup] = useState<string>(classes[0]?.name ?? 'Grade 12 · Science');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (classes.length && !classes.some((c) => c.name === classGroup)) {
      setClassGroup(classes[0].name);
    }
  }, [classes, classGroup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter student full name.');
      return;
    }
    if (password.trim() && password.trim().length < 6) {
      setError('Initial password must be at least 6 characters (or leave blank to auto-generate).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const created = await addStudent({
        name,
        gender,
        homeroom: classGroup,
        classGroup,
        email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@school.edu`,
        allowedZones: ['Main Gate'],
        guardianName: guardianName.trim() || undefined,
        guardianPhone: guardianPhone.trim() || undefined,
        password: password.trim() || undefined,
      });
      if (!created) return;

      setName('');
      setEmail('');
      setGender('Female');
      setGuardianName('');
      setGuardianPhone('');
      setPassword('');
      setAddStudentModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DialogShell
      open={addStudentModalOpen}
      onOpenChange={setAddStudentModalOpen}
      title="Add New Student"
      description="Create a student profile so they can check in at the school gate QR."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field className="sm:col-span-2" data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="std-name">Full Name *</FieldLabel>
              <Input
                id="std-name"
                type="text"
                value={name}
                aria-invalid={!!error || undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Clara Jensen"
              />
            </Field>

            <Field>
              <FieldLabel>Class</FieldLabel>
              <Select value={classGroup} onValueChange={setClassGroup}>
                <SelectTrigger aria-label="Select class">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {classes.map((cg) => (
                      <SelectItem key={cg.id} value={cg.name}>
                        {cg.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>Gender</FieldLabel>
              <Select value={gender} onValueChange={(v) => setGender(v as UserGender)}>
                <SelectTrigger aria-label="Select gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Male">Male</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="std-email">School Email</FieldLabel>
              <Input
                id="std-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="clara.jensen@school.edu"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="std-guardian">Parent / Guardian Name</FieldLabel>
              <Input
                id="std-guardian"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="e.g. Sarah Jensen"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="std-phone">Guardian Phone</FieldLabel>
              <Input
                id="std-phone"
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="(555) 210-3344"
              />
            </Field>

            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="std-password">Initial Mobile Password (Optional)</FieldLabel>
              <Input
                id="std-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to auto-generate a temporary password"
              />
            </Field>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddStudentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Provisioning...' : 'Save Student'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </DialogShell>
  );
};
