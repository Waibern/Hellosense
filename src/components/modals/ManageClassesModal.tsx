import React, { useState } from 'react';
import { BookOpen, Check, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useAttendance } from '@/context/AttendanceContext';
import { DialogShell } from '@/components/ui/DialogShell';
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
import { SchoolClass } from '@/types/attendance';

export const ManageClassesModal: React.FC = () => {
  const {
    manageClassesModalOpen,
    setManageClassesModalOpen,
    classes,
    students,
    addClass,
    updateClass,
    deleteClass,
  } = useAttendance();

  const [newName, setNewName] = useState('');
  const [newTeacher, setNewTeacher] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editTeacher, setEditTeacher] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [deletingClass, setDeletingClass] = useState<SchoolClass | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await addClass({
      name: newName,
      homeroomTeacher: newTeacher,
      room: newRoom,
    });
    if (created) {
      setNewName('');
      setNewTeacher('');
      setNewRoom('');
    }
  };

  const startEdit = (cls: SchoolClass) => {
    setDeletingClass(null);
    setEditingId(cls.id);
    setEditName(cls.name);
    setEditTeacher(cls.homeroomTeacher);
    setEditRoom(cls.room);
  };

  const saveEdit = async (classId: string) => {
    const ok = await updateClass(classId, {
      name: editName,
      homeroomTeacher: editTeacher,
      room: editRoom,
    });
    if (ok) setEditingId(null);
  };

  const startDelete = (cls: SchoolClass) => {
    setEditingId(null);
    setDeletingClass(cls);
    const other = classes.find((c) => c.id !== cls.id);
    setReassignTarget(other?.name ?? '');
  };

  const confirmDelete = async () => {
    if (!deletingClass) return;
    const ok = await deleteClass(deletingClass.id, reassignTarget || undefined);
    if (ok) {
      setDeletingClass(null);
      setReassignTarget('');
    }
  };

  return (
    <DialogShell
      open={manageClassesModalOpen}
      onOpenChange={(open) => {
        setManageClassesModalOpen(open);
        if (!open) {
          setEditingId(null);
          setDeletingClass(null);
        }
      }}
      title="Manage Classes & Homerooms"
      description="Create, rename, edit rooms/teachers, or delete classes. Enrolled students migrate cleanly."
      maxWidthClass="max-w-2xl"
    >
      <div className="flex flex-col gap-4">
        {/* Create Class Form */}
        <form
          onSubmit={handleCreate}
          className="rounded-[16px] border border-[#E6EAF0] bg-[#F8FAFC] p-3.5"
        >
          <p className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A]">
            <Plus className="size-3.5 text-[#2D73DB]" />
            Add New Class
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <Input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Class name (e.g. Grade 10 · Arts)"
              aria-label="New class name"
              className="h-8.5 text-[12.5px] sm:col-span-5"
            />
            <Input
              type="text"
              value={newTeacher}
              onChange={(e) => setNewTeacher(e.target.value)}
              placeholder="Homeroom teacher"
              aria-label="Homeroom teacher"
              className="h-8.5 text-[12.5px] sm:col-span-4"
            />
            <Input
              type="text"
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              placeholder="Room 104"
              aria-label="Classroom number"
              className="h-8.5 text-[12.5px] sm:col-span-3"
            />
          </div>
          <div className="mt-2.5 flex justify-end">
            <Button type="submit" size="sm" disabled={!newName.trim()}>
              <Plus className="size-3.5" />
              Create Class
            </Button>
          </div>
        </form>

        {/* Delete Reassignment Banner */}
        {deletingClass && (
          <div className="rounded-[16px] border border-[#FECACA] bg-[#FEF2F2] p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold text-[#991B1B]">
                  Delete &ldquo;{deletingClass.name}&rdquo;?
                </p>
                <p className="mt-0.5 text-[12px] text-[#B91C1C]">
                  {(() => {
                    const count = students.filter((s) => s.classGroup === deletingClass.name).length;
                    return count > 0
                      ? `${count} enrolled student${count === 1 ? '' : 's'} will be reassigned to the class you choose below.`
                      : 'No students are currently assigned to this class.';
                  })()}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setDeletingClass(null)}
                aria-label="Cancel delete"
                className="size-7 text-[#B91C1C] hover:bg-white/60"
              >
                <X className="size-3.5" />
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {students.some((s) => s.classGroup === deletingClass.name) && (
                <div className="min-w-[190px] flex-1">
                  <Select value={reassignTarget} onValueChange={setReassignTarget}>
                    <SelectTrigger className="h-8 bg-white text-[12px]">
                      <SelectValue placeholder="Reassign students to..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {classes
                          .filter((c) => c.id !== deletingClass.id)
                          .map((c) => (
                            <SelectItem key={c.id} value={c.name}>
                              {c.name}
                            </SelectItem>
                          ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button
                type="button"
                size="sm"
                onClick={confirmDelete}
                className="bg-[#D13B38] text-white hover:bg-[#B91C1C]"
              >
                Confirm Delete
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDeletingClass(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Existing Classes List */}
        <ScrollArea className="max-h-[300px] pr-2">
          <div className="flex flex-col gap-2">
            {classes.map((cls) => {
              const memberCount = students.filter((s) => s.classGroup === cls.name).length;
              const isEditing = editingId === cls.id;

              return (
                <div
                  key={cls.id}
                  className="rounded-[14px] border border-[#E6EAF0] bg-white p-3 transition-colors hover:border-[#CBD5E1]"
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveEdit(cls.id);
                      }}
                      className="flex flex-col gap-2"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <Input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Class name"
                          aria-label="Edit class name"
                          className="h-8 text-[12.5px] sm:col-span-5"
                        />
                        <Input
                          type="text"
                          value={editTeacher}
                          onChange={(e) => setEditTeacher(e.target.value)}
                          placeholder="Teacher"
                          aria-label="Edit teacher"
                          className="h-8 text-[12.5px] sm:col-span-4"
                        />
                        <Input
                          type="text"
                          value={editRoom}
                          onChange={(e) => setEditRoom(e.target.value)}
                          placeholder="Room"
                          aria-label="Edit room"
                          className="h-8 text-[12.5px] sm:col-span-3"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingId(null)}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          className="h-7 gap-1 px-2.5 text-[11px]"
                        >
                          <Check className="size-3" />
                          Save Class
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-[#E6EAF0] bg-[#F8FAFC] text-[#2D73DB]">
                          <BookOpen className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-[13px] font-semibold text-[#0F172A]">
                              {cls.name}
                            </span>
                            <Badge variant="secondary" className="text-[10px]">
                              {cls.shortLabel}
                            </Badge>
                          </div>
                          <p className="truncate text-[11.5px] text-[#64748B]">
                            {cls.homeroomTeacher} · {cls.room}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="gap-1 tabular-nums">
                          <Users className="size-3 text-[#64748B]" />
                          {memberCount}
                        </Badge>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => startEdit(cls)}
                          aria-label={`Modify ${cls.name}`}
                          className="size-7 text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2D73DB]"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={classes.length <= 1}
                          onClick={() => startDelete(cls)}
                          aria-label={`Delete ${cls.name}`}
                          className="size-7 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#D13B38]"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </div>
    </DialogShell>
  );
};
