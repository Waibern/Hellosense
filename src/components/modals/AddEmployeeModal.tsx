import React, { useState } from 'react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ClassGroup } from '@/types/attendance';

const CLASS_GROUPS: ClassGroup[] = [
  'Grade 10 · Science',
  'Grade 11 · Science',
  'Grade 11 · Arts',
  'Grade 12 · Science',
  'Grade 12 · Social',
];

export const AddEmployeeModal: React.FC = () => {
  const { addStudentModalOpen, setAddStudentModalOpen, addStudent } = useAttendance();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [classGroup, setClassGroup] = useState<ClassGroup>('Grade 12 · Science');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter student full name.');
      return;
    }

    addStudent({
      name,
      homeroom: classGroup,
      classGroup,
      email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@school.edu`,
      allowedZones: ['Main Gate'],
    });

    setName('');
    setEmail('');
    setError('');
    setAddStudentModalOpen(false);
  };

  return (
    <DialogShell
      open={addStudentModalOpen}
      onOpenChange={setAddStudentModalOpen}
      title="Add New Student"
      description="Create a student profile so they can check in at the school gate QR."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12.5px] font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="std-name" className="mb-1 block text-[12px] font-medium text-[#475569]">
              Full Name *
            </label>
            <Input
              id="std-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Clara Jensen"
            />
          </div>
          <div>
            <span className="mb-1 block text-[12px] font-medium text-[#475569]">
              Class
            </span>
            <Select
              value={classGroup}
              onValueChange={(v) => setClassGroup(v as ClassGroup)}
            >
              <SelectTrigger aria-label="Select class">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {CLASS_GROUPS.map((cg) => (
                    <SelectItem key={cg} value={cg}>
                      {cg}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="std-email" className="mb-1 block text-[12px] font-medium text-[#475569]">
              School Email
            </label>
            <Input
              id="std-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="clara.jensen@school.edu"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setAddStudentModalOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit">Save Student</Button>
        </div>
      </form>
    </DialogShell>
  );
};
