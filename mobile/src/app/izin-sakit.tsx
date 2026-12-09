import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Paperclip,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';
import { formatDateKey, formatIndonesianDate, formatMonthYear } from '@/lib/attendance-engine';
import { formatAttachmentByteSize } from '@/lib/attachmentUtils';
import { optimizeLeavePhoto } from '@/lib/imageCompression';
import type { LeaveType } from '@/types/attendance';

const WEEKDAYS = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

function parseDateKeyLocal(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function countRangeDays(startKey: string, endKey: string): number {
  const start = parseDateKeyLocal(startKey).getTime();
  const end = parseDateKeyLocal(endKey).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 1;
  return Math.round((end - start) / 86_400_000) + 1;
}

export default function IzinSakitScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const { leaves, submitLeaveRequest } = useAttendance();

  const today = new Date();
  const todayKey = formatDateKey(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = formatDateKey(tomorrow);

  const [type, setType] = useState<LeaveType>('izin');
  const initialDateKey = params.date || todayKey;
  const [startDate, setStartDate] = useState(initialDateKey);
  const [endDate, setEndDate] = useState(initialDateKey);
  const [selectingEnd, setSelectingEnd] = useState(false);

  const initialCalDate = parseDateKeyLocal(initialDateKey);
  const [viewYear, setViewYear] = useState(initialCalDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialCalDate.getMonth());

  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | undefined>();
  const [attachmentUri, setAttachmentUri] = useState<string | undefined>();
  const [attachmentMimeType, setAttachmentMimeType] = useState<string | undefined>();
  const [attachmentMeta, setAttachmentMeta] = useState<string | undefined>();
  const [optimizingAttachment, setOptimizingAttachment] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const calendarCells = useMemo<CalendarCell[]>(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const list: CalendarCell[] = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const d = new Date(viewYear, viewMonth - 1, dayNum);
      list.push({ dateKey: formatDateKey(d), dayNumber: dayNum, inCurrentMonth: false });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(viewYear, viewMonth, dNum);
      list.push({ dateKey: formatDateKey(d), dayNumber: dNum, inCurrentMonth: true });
    }
    const trailing = (7 - (list.length % 7)) % 7;
    for (let t = 1; t <= trailing; t++) {
      const d = new Date(viewYear, viewMonth + 1, t);
      list.push({ dateKey: formatDateKey(d), dayNumber: t, inCurrentMonth: false });
    }
    return list;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDateCell = (dateKey: string) => {
    if (!selectingEnd) {
      setStartDate(dateKey);
      setEndDate(dateKey);
      setSelectingEnd(true);
    } else {
      if (dateKey < startDate) {
        setEndDate(startDate);
        setStartDate(dateKey);
      } else {
        setEndDate(dateKey);
      }
      setSelectingEnd(false);
    }
  };

  const selectSingleDay = (dateKey: string) => {
    const parsed = parseDateKeyLocal(dateKey);
    setViewYear(parsed.getFullYear());
    setViewMonth(parsed.getMonth());
    setStartDate(dateKey);
    setEndDate(dateKey);
    setSelectingEnd(false);
  };

  const totalDays = countRangeDays(startDate, endDate);

  const clearAttachment = () => {
    setAttachmentUri(undefined);
    setAttachmentName(undefined);
    setAttachmentMimeType(undefined);
    setAttachmentMeta(undefined);
  };

  const processPickedAsset = async (
    asset: ImagePicker.ImagePickerAsset,
    fallbackPrefix: string
  ) => {
    setOptimizingAttachment(true);
    try {
      const optimized = await optimizeLeavePhoto(
        asset.uri,
        asset.fileName,
        fallbackPrefix
      );
      let sizeLabel: string | undefined;
      try {
        const res = await fetch(optimized.uri);
        const blob = await res.blob();
        if (blob.size > 0) {
          sizeLabel = formatAttachmentByteSize(blob.size);
        }
      } catch {
        // Optional size indicator; ignore if unavailable
      }
      setAttachmentUri(optimized.uri);
      setAttachmentName(optimized.fileName);
      setAttachmentMimeType(optimized.mimeType);
      setAttachmentMeta(
        [sizeLabel, optimized.format.toUpperCase()].filter(Boolean).join(' · ') || undefined
      );
    } catch {
      setError('Gagal memproses foto lampiran. Silakan coba foto lain.');
    } finally {
      setOptimizingAttachment(false);
    }
  };

  const pickFromGallery = async () => {
    if (optimizingAttachment || submitting) return;
    setError('');
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setError('Izin galeri ditolak. Aktifkan akses foto di Settings iPhone.');
          return;
        }
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (!res.canceled && res.assets[0]) {
        await processPickedAsset(res.assets[0], 'lampiran-galeri');
      }
    } catch {
      setError('Gagal membuka galeri lampiran. Periksa izin penyimpanan.');
    }
  };

  const takePhoto = async () => {
    if (optimizingAttachment || submitting) return;
    setError('');
    try {
      if (Platform.OS === 'web') {
        await pickFromGallery();
        return;
      }
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setError('Izin kamera ditolak. Aktifkan akses kamera di Settings iPhone.');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (!res.canceled && res.assets[0]) {
        await processPickedAsset(res.assets[0], 'foto-bukti');
      }
    } catch {
      setError('Gagal membuka kamera. Pastikan izin kamera aktif.');
    }
  };

  const handleSubmit = async () => {
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await submitLeaveRequest({
        type,
        startDate: startDate.trim(),
        endDate: endDate.trim(),
        reason,
        attachmentName,
        attachmentUri,
        attachmentMimeType,
      });
      if (!res.ok) {
        setError(res.error || 'Gagal mengirim pengajuan.');
        return;
      }
      setReason('');
      clearAttachment();
      setSuccessMsg(
        `Pengajuan ${type === 'izin' ? 'Izin' : 'Sakit'} terkirim! Menunggu persetujuan wali kelas/admin.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <HoverUpPage>
      <ScrollView
        className="flex-1 bg-white"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
      <TopGradientHeader intensity="soft">
        <View className="px-5 pb-4 flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="w-9 h-9 rounded-full bg-white/85 border border-slate-200 items-center justify-center"
          >
            <ArrowLeft size={18} color="#0F172A" />
          </Pressable>
          <View>
            <Text className="text-[20px] font-bold text-slate-900 tracking-tight">
              Pengajuan Izin & Sakit
            </Text>
            <Text className="text-[12.5px] text-slate-500">
              Cegah status Alpha saat berhalangan hadir
            </Text>
          </View>
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-12 pt-2">
        <Card className="p-5 mb-6">
          <Text className="text-[13px] font-semibold text-slate-700 mb-2">
            Kategori Pengajuan
          </Text>
          <SegmentedControl
            value={type}
            onChange={setType}
            options={[
              { label: 'Izin', value: 'izin' },
              { label: 'Sakit', value: 'sakit' },
            ]}
            className="mb-4"
          />

          {/* Quick date helpers */}
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-[13px] font-semibold text-slate-700">
              Rentang Tanggal
            </Text>
            <View className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]">
              <Text className="text-[11.5px] font-bold text-[#1D4ED8]">
                {totalDays} hari
              </Text>
            </View>
          </View>

          <View className="flex-row gap-2 mb-3">
            <Pressable
              onPress={() => selectSingleDay(todayKey)}
              className={`px-3 py-1.5 rounded-full border ${
                startDate === todayKey && endDate === todayKey
                  ? 'bg-[#EFF6FF] border-[#2563EB]'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Text
                className={`text-[12px] font-semibold ${
                  startDate === todayKey && endDate === todayKey
                    ? 'text-[#1D4ED8]'
                    : 'text-slate-700'
                }`}
              >
                Hari Ini
              </Text>
            </Pressable>
            <Pressable
              onPress={() => selectSingleDay(tomorrowKey)}
              className={`px-3 py-1.5 rounded-full border ${
                startDate === tomorrowKey && endDate === tomorrowKey
                  ? 'bg-[#EFF6FF] border-[#2563EB]'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Text
                className={`text-[12px] font-semibold ${
                  startDate === tomorrowKey && endDate === tomorrowKey
                    ? 'text-[#1D4ED8]'
                    : 'text-slate-700'
                }`}
              >
                Besok
              </Text>
            </Pressable>
          </View>

          {/* Selected Range Summary */}
          <View className="flex-row gap-2.5 mb-3">
            <View className="flex-1 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
              <Text className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                Mulai
              </Text>
              <View className="flex-row items-center gap-1.5 mt-0.5">
                <Calendar size={13} color="#2563EB" />
                <Text className="text-[12.5px] font-bold text-slate-800" numberOfLines={1}>
                  {formatIndonesianDate(startDate)}
                </Text>
              </View>
            </View>
            <View className="flex-1 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
              <Text className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                Selesai
              </Text>
              <View className="flex-row items-center gap-1.5 mt-0.5">
                <Calendar size={13} color="#2563EB" />
                <Text className="text-[12.5px] font-bold text-slate-800" numberOfLines={1}>
                  {formatIndonesianDate(endDate)}
                </Text>
              </View>
            </View>
          </View>

          {/* Interactive Range Calendar */}
          <View className="rounded-2xl border border-slate-200 bg-white p-3 mb-4">
            <View className="flex-row items-center justify-between mb-2">
              <Pressable
                onPress={goPrevMonth}
                className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 items-center justify-center"
              >
                <ChevronLeft size={16} color="#334155" />
              </Pressable>
              <Text className="text-[14px] font-bold text-slate-900">
                {formatMonthYear(viewYear, viewMonth)}
              </Text>
              <Pressable
                onPress={goNextMonth}
                className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 items-center justify-center"
              >
                <ChevronRight size={16} color="#334155" />
              </Pressable>
            </View>

            <View className="flex-row mb-1">
              {WEEKDAYS.map((day, idx) => (
                <View key={`${day}-${idx}`} className="w-[14.28%] items-center py-1">
                  <Text className="text-[11px] font-semibold text-slate-400">
                    {day}
                  </Text>
                </View>
              ))}
            </View>

            <View className="flex-row flex-wrap">
              {calendarCells.map((cell) => {
                const isStart = cell.dateKey === startDate;
                const isEnd = cell.dateKey === endDate;
                const isEndpoint = isStart || isEnd;
                const isInBetween =
                  cell.dateKey > startDate && cell.dateKey < endDate;
                const hasRange = startDate !== endDate;
                const isToday = cell.dateKey === todayKey;

                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => handleSelectDateCell(cell.dateKey)}
                    className="w-[14.28%] h-10 items-center justify-center relative"
                  >
                    {hasRange && (isInBetween || isStart || isEnd) ? (
                      <View
                        className="absolute inset-y-1 bg-[#EFF6FF]"
                        style={{
                          left: isStart ? '50%' : 0,
                          right: isEnd ? '50%' : 0,
                        }}
                      />
                    ) : null}

                    <View
                      className={`w-8 h-8 rounded-full items-center justify-center ${
                        isEndpoint
                          ? 'bg-[#2563EB]'
                          : isToday
                          ? 'border border-[#93C5FD]'
                          : ''
                      }`}
                    >
                      <Text
                        className={`text-[13px] ${
                          isEndpoint
                            ? 'font-bold text-white'
                            : isInBetween
                            ? 'font-semibold text-[#1D4ED8]'
                            : cell.inCurrentMonth
                            ? 'font-medium text-slate-800'
                            : 'font-normal text-slate-300'
                        }`}
                      >
                        {cell.dayNumber}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text className="text-[11px] text-slate-400 text-center mt-2">
              {selectingEnd
                ? 'Ketuk tanggal selesai untuk melengkapi rentang'
                : 'Ketuk tanggal mulai lalu ketuk tanggal selesai'}
            </Text>
          </View>

          <Input
            label={
              type === 'sakit'
                ? 'Keluhan / Keterangan Dokter'
                : 'Alasan Izin'
            }
            value={reason}
            onChangeText={setReason}
            placeholder={
              type === 'sakit'
                ? 'Contoh: Demam tinggi, istirahat 1 hari'
                : 'Contoh: Urusan keluarga mendadak'
            }
            multiline
            numberOfLines={3}
            className="min-h-[84px]"
            containerClassName="mb-4"
          />

          <View className="p-3.5 rounded-2xl border border-dashed border-blue-300 bg-[#EFF6FF]/60 mb-4">
            <View className="flex-row items-center justify-between gap-2 mb-2.5">
              <View className="flex-row items-center gap-2 flex-1">
                <Paperclip size={17} color="#2563EB" />
                <Text
                  className="text-[13px] font-medium text-[#1D4ED8] flex-1"
                  numberOfLines={1}
                >
                  {optimizingAttachment
                    ? 'Mengoptimalkan foto...'
                    : attachmentName
                    ? `Terlampir: ${attachmentName}`
                    : 'Lampirkan Surat Dokter / Bukti (Opsional)'}
                </Text>
              </View>
              {attachmentMeta ? (
                <View className="px-2 py-0.5 rounded-full bg-white border border-blue-200">
                  <Text className="text-[10.5px] font-semibold text-[#1D4ED8]">
                    {attachmentMeta}
                  </Text>
                </View>
              ) : null}
              {attachmentUri ? (
                <Pressable
                  onPress={clearAttachment}
                  disabled={optimizingAttachment || submitting}
                  className="w-7 h-7 rounded-full bg-white border border-slate-200 items-center justify-center"
                >
                  <X size={14} color="#64748B" />
                </Pressable>
              ) : null}
            </View>

            {attachmentUri ? (
              <Image
                source={{ uri: attachmentUri }}
                className="w-full h-36 rounded-xl mb-2.5 bg-slate-100"
                resizeMode="cover"
              />
            ) : null}

            <View className="flex-row gap-2">
              {Platform.OS !== 'web' ? (
                <Pressable
                  onPress={takePhoto}
                  disabled={optimizingAttachment || submitting}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#2563EB] ${
                    optimizingAttachment || submitting ? 'opacity-60' : 'active:opacity-85'
                  }`}
                >
                  <Camera size={15} color="#FFFFFF" />
                  <Text className="text-[12.5px] font-semibold text-white">
                    Ambil Foto
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={pickFromGallery}
                disabled={optimizingAttachment || submitting}
                className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white border border-blue-200 ${
                  optimizingAttachment || submitting ? 'opacity-60' : 'active:bg-blue-50'
                }`}
              >
                <ImageIcon size={15} color="#2563EB" />
                <Text className="text-[12.5px] font-semibold text-[#1D4ED8]">
                  Pilih dari Galeri
                </Text>
              </Pressable>
            </View>
          </View>

          {error ? (
            <Text className="text-[12.5px] text-red-600 font-medium mb-3">
              {error}
            </Text>
          ) : null}

          {successMsg ? (
            <View className="flex-row items-center gap-2 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 mb-3">
              <CheckCircle2 size={18} color="#16A34A" />
              <Text className="text-[12.5px] text-emerald-700 font-medium flex-1">
                {successMsg}
              </Text>
            </View>
          ) : null}

          <Button
            label={
              submitting
                ? 'Mengirim...'
                : optimizingAttachment
                ? 'Memproses Lampiran...'
                : `Kirim Pengajuan ${type === 'izin' ? 'Izin' : 'Sakit'}`
            }
            size="lg"
            disabled={submitting || optimizingAttachment}
            onPress={handleSubmit}
          />
        </Card>

        {/* Leave History */}
        <Text className="text-[17px] font-bold text-slate-900 mb-3">
          Riwayat Pengajuan Saya
        </Text>
        <View className="gap-3">
          {leaves.length === 0 ? (
            <Card className="p-5 items-center">
              <Text className="text-[13.5px] text-slate-500">
                Belum ada pengajuan Izin atau Sakit.
              </Text>
            </Card>
          ) : (
            leaves.map((lv) => (
              <Card key={lv.id} className="p-4">
                <View className="flex-row items-center justify-between mb-2">
                  <Badge
                    label={lv.type === 'izin' ? 'Izin' : 'Sakit'}
                    tone="blue"
                  />
                  <Badge
                    label={lv.status}
                    tone={
                      lv.status === 'Disetujui'
                        ? 'green'
                        : lv.status === 'Ditolak'
                        ? 'red'
                        : 'amber'
                    }
                  />
                </View>
                <Text className="text-[14.5px] font-semibold text-slate-900">
                  {lv.startDate}
                  {lv.endDate !== lv.startDate ? ` s/d ${lv.endDate}` : ''}
                </Text>
                <Text className="text-[13px] text-slate-600 mt-1 leading-5">
                  {lv.reason}
                </Text>
                {lv.attachmentName ? (
                  <View className="flex-row items-center gap-1.5 mt-2">
                    <FileText size={13} color="#2563EB" />
                    <Text className="text-[12px] text-[#2563EB] font-medium">
                      {lv.attachmentName}
                    </Text>
                  </View>
                ) : null}
                <Text className="text-[11px] text-slate-400 mt-2">
                  Diajukan {lv.createdAt}
                </Text>
              </Card>
            ))
          )}
        </View>
      </View>
    </ScrollView>
    </HoverUpPage>
  );
}
