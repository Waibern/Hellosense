import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import { AddStudentInput, useAttendance } from '@/context/AttendanceContext';
import type { UserGender } from '@/types/attendance';
import { DialogShell } from '@/components/ui/DialogShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const ImportStudentsModal: React.FC = () => {
  const {
    importStudentsModalOpen,
    setImportStudentsModalOpen,
    classes,
    importStudentsBatch,
  } = useAttendance();

  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);
  const [defaultClass, setDefaultClass] = useState<string>(
    classes[0]?.name ?? 'Grade 12 · Science'
  );
  const [defaultGender, setDefaultGender] = useState<UserGender>('Female');

  useEffect(() => {
    if (classes.length && !classes.some((c) => c.name === defaultClass)) {
      setDefaultClass(classes[0].name);
    }
  }, [classes, defaultClass]);

  const parsedRows = useMemo<AddStudentInput[]>(() => {
    const classNames = classes.map((c) => c.name);
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const results: AddStudentInput[] = [];
    for (const line of lines) {
      const cols = line.split(',').map((c) => c.trim());
      const name = cols[0];
      if (!name || name.toLowerCase() === 'name') continue;

      const matchedClass = cols[1]
        ? classNames.find((cn) => cn.toLowerCase() === cols[1].toLowerCase()) ??
          classNames.find((cn) => cn.toLowerCase().includes(cols[1].toLowerCase())) ??
          defaultClass
        : defaultClass;

      const email =
        cols[2] && cols[2].includes('@')
          ? cols[2]
          : `${name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@school.edu`;

      const rawGender = (cols[5] ?? '').toLowerCase();
      const gender: UserGender =
        rawGender === 'male' || rawGender === 'm'
          ? 'Male'
          : rawGender === 'female' || rawGender === 'f'
            ? 'Female'
            : defaultGender;

      results.push({
        name,
        gender,
        classGroup: matchedClass,
        homeroom: matchedClass,
        email,
        allowedZones: ['Main Gate'],
        guardianName: cols[3] || undefined,
        guardianPhone: cols[4] || undefined,
      });
    }
    return results;
  }, [rawText, classes, defaultClass, defaultGender]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const count = await importStudentsBatch(parsedRows);
      if (count > 0) {
        setRawText('');
        setImportStudentsModalOpen(false);
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <DialogShell
      open={importStudentsModalOpen}
      onOpenChange={setImportStudentsModalOpen}
      title="Batch Import Students (CSV)"
      description="Paste comma-separated rows (Name, Class, Email, Guardian, Phone, Gender) or upload a .csv file."
      maxWidthClass="max-w-2xl"
    >
      <FieldGroup>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <Field className="flex-row items-center gap-2">
              <FieldLabel className="shrink-0">Fallback Class:</FieldLabel>
              <Select value={defaultClass} onValueChange={setDefaultClass}>
                <SelectTrigger className="h-8 w-[180px] text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field className="flex-row items-center gap-2">
              <FieldLabel className="shrink-0">Default Gender:</FieldLabel>
              <Select
                value={defaultGender}
                onValueChange={(v) => setDefaultGender(v as UserGender)}
              >
                <SelectTrigger aria-label="Default student gender" className="h-8 w-[110px] text-[12px]">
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
          </div>

          <label className="apple-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium text-foreground transition-colors hover:border-primary/45 hover:text-primary">
            <Upload className="size-3.5" />
            Load .csv file
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <Textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={4}
          aria-label="CSV student lines"
          placeholder="Name, Class, Email, Guardian Name, Guardian Phone, Male/Female"
          className="bg-secondary/50 font-mono text-[12px]"
        />

        <div className="rounded-[16px] border border-border bg-card p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
              <FileSpreadsheet className="size-3.5 text-primary" />
              Preview Ready
            </span>
            <Badge variant="cobalt">{parsedRows.length} students</Badge>
          </div>

          <ScrollArea className="max-h-[140px]">
            {parsedRows.length === 0 ? (
              <Empty className="py-5">
                <EmptyHeader>
                  <EmptyMedia>
                    <FileSpreadsheet />
                  </EmptyMedia>
                  <EmptyTitle>Enter at least one student name to preview</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="divide-y divide-border/60">
                {parsedRows.map((row, idx) => (
                  <div
                    key={`${row.name}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-[12px]"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-foreground">{row.name}</span>
                      <span className="ml-2 text-[11px] text-muted-foreground">{row.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{row.gender ?? defaultGender}</Badge>
                      <Badge variant="secondary">{row.classGroup}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setImportStudentsModalOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={parsedRows.length === 0 || importing}
          >
            {importing
              ? 'Importing...'
              : `Import ${parsedRows.length} Student${parsedRows.length === 1 ? '' : 's'}`}
          </Button>
        </div>
      </FieldGroup>
    </DialogShell>
  );
};
