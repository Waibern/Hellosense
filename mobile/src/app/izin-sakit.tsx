import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Paperclip,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';
import { formatDateKey } from '@/lib/attendance-engine';
import type { LeaveType } from '@/types/attendance';

export default function IzinSakitScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const { leaves, submitLeaveRequest } = useAttendance();

  const todayKey = formatDateKey(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = formatDateKey(tomorrow);

  const [type, setType] = useState<LeaveType>('izin');
  const [startDate, setStartDate] = useState(params.date || todayKey);
  const [endDate, setEndDate] = useState(params.date || todayKey);
  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | undefined>();
  const [attachmentUri, setAttachmentUri] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const pickAttachment = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (!res.canceled && res.assets[0]) {
        const asset = res.assets[0];
        setAttachmentUri(asset.uri);
        setAttachmentName(asset.fileName || 'lampiran-bukti.jpg');
      }
    } catch {
      setError('Gagal membuka galeri lampiran. Periksa izin penyimpanan.');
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
      });
      if (!res.ok) {
        setError(res.error || 'Gagal mengirim pengajuan.');
        return;
      }
      setReason('');
      setAttachmentName(undefined);
      setAttachmentUri(undefined);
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
          <View className="flex-row gap-2 mb-3">
            <Pressable
              onPress={() => {
                setStartDate(todayKey);
                setEndDate(todayKey);
              }}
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
                Hari Ini ({todayKey})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setStartDate(tomorrowKey);
                setEndDate(tomorrowKey);
              }}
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
                Besok ({tomorrowKey})
              </Text>
            </Pressable>
          </View>

          <View className="flex-row gap-3 mb-3.5">
            <Input
              label="Tanggal Mulai"
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              containerClassName="flex-1"
              leftIcon={<Calendar size={16} color="#64748B" />}
            />
            <Input
              label="Tanggal Selesai"
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              containerClassName="flex-1"
              leftIcon={<Calendar size={16} color="#64748B" />}
            />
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

          <Pressable
            onPress={pickAttachment}
            className="flex-row items-center justify-between p-3.5 rounded-2xl border border-dashed border-blue-300 bg-[#EFF6FF]/60 mb-4"
          >
            <View className="flex-row items-center gap-2.5 flex-1">
              <Paperclip size={18} color="#2563EB" />
              <Text
                className="text-[13px] font-medium text-[#1D4ED8] flex-1"
                numberOfLines={1}
              >
                {attachmentName
                  ? `Terlampir: ${attachmentName}`
                  : 'Lampirkan Surat Dokter / Bukti (Opsional)'}
              </Text>
            </View>
            <Text className="text-[12px] font-bold text-[#2563EB]">Pilih</Text>
          </Pressable>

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
                : `Kirim Pengajuan ${type === 'izin' ? 'Izin' : 'Sakit'}`
            }
            size="lg"
            disabled={submitting}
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
