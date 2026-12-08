import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Clock,
  LogOut,
  Mail,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useFloatingTabBarClearance } from '@/components/ui/FloatingPillTabBar';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';

const ALPHA_CUTOFF_OPTIONS = ['10:00', '11:00', '12:00', '13:00'];

export default function ProfilScreen() {
  const router = useRouter();
  const bottomClearance = useFloatingTabBarClearance();
  const {
    user,
    policy,
    todayRecord,
    summaryThisMonth,
    updatePolicy,
    simulateAlphaToday,
    resetDemoData,
    logout,
  } = useAttendance();
  const [feedback, setFeedback] = useState('');

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerStyle={{ paddingBottom: bottomClearance }}
      showsVerticalScrollIndicator={false}
    >
      <TopGradientHeader intensity="soft">
        <View className="px-5 pb-5">
          <Text className="text-[22px] font-bold text-slate-900 tracking-tight mb-4">
            Profil Saya
          </Text>

          <Card className="p-5 flex-row items-center gap-4">
            <Avatar initials={user.avatarInitials} size={58} />
            <View className="flex-1">
              <Text className="text-[18px] font-bold text-slate-900">
                {user.name}
              </Text>
              <Text className="text-[13.5px] text-slate-500 mt-0.5">
                {user.role} • {user.department}
              </Text>
              <View className="flex-row items-center gap-2 mt-2 flex-wrap">
                <Badge label="Role: Student" tone="blue" />
                <Badge label={user.employeeCode} tone="slate" />
                <Badge
                  label={user.accountStatus === 'Suspended' ? 'Suspended' : 'Active'}
                  tone={user.accountStatus === 'Suspended' ? 'red' : 'green'}
                />
              </View>
            </View>
          </Card>
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-4 gap-4">
        {/* Account Details */}
        <Card className="p-5">
          <Text className="text-[15px] font-bold text-slate-900 mb-3">
            Informasi Akun
          </Text>
          <View className="gap-3">
            <View className="flex-row items-center gap-3">
              <Mail size={17} color="#2563EB" />
              <Text className="text-[14px] text-slate-700">{user.email}</Text>
            </View>
            <View className="flex-row items-center gap-3">
              <QrCode size={17} color="#2563EB" />
              <Text className="text-[14px] text-slate-700">
                Gerbang Presensi: Main Gate QR A1 (Masuk Saja)
              </Text>
            </View>
          </View>
        </Card>

        {/* Shift & Alpha Policy */}
        <Card className="p-5">
          <View className="flex-row items-center gap-2 mb-3">
            <ShieldCheck size={18} color="#2563EB" />
            <Text className="text-[15px] font-bold text-slate-900">
              Kebijakan Jam Sekolah & Alpha
            </Text>
          </View>
          <View className="gap-2.5 bg-[#EFF6FF]/70 rounded-2xl p-4 border border-[#DBEAFE]">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Clock size={14} color="#2563EB" />
                <Text className="text-[13px] text-slate-700">Gerbang Dibuka</Text>
              </View>
              <Text className="text-[13px] font-bold text-slate-900">
                {policy.startTime} WIB
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] text-slate-700">
                Bel Masuk (Tepat Waktu)
              </Text>
              <Text className="text-[13px] font-bold text-emerald-700">
                {policy.onTimeLimit} WIB
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] text-slate-700">
                Batas Otomatis Alpha
              </Text>
              <Text className="text-[13px] font-bold text-red-600">
                {policy.alphaCutoff} WIB
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-1.5 pt-1">
              {ALPHA_CUTOFF_OPTIONS.map((opt) => {
                const active = policy.alphaCutoff === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => {
                      updatePolicy({ alphaCutoff: opt });
                      setFeedback(`Batas Alpha diperbarui ke ${opt} WIB.`);
                    }}
                    className={`px-2.5 py-1 rounded-full border ${
                      active
                        ? 'bg-[#2563EB] border-[#2563EB]'
                        : 'bg-white border-blue-200'
                    }`}
                  >
                    <Text
                      className={`text-[11.5px] font-semibold ${
                        active ? 'text-white' : 'text-[#1D4ED8]'
                      }`}
                    >
                      {opt} WIB
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] text-slate-700">Jam Pulang Sekolah</Text>
              <Text className="text-[13px] font-bold text-slate-900">
                {policy.endTime} WIB
              </Text>
            </View>
          </View>
          <Text className="text-[12px] text-slate-500 mt-3 leading-4">
            Total bulan ini: {summaryThisMonth.hadir + summaryThisMonth.terlambat}{' '}
            Hadir, {summaryThisMonth.izin} Izin, {summaryThisMonth.sakit} Sakit,{' '}
            {summaryThisMonth.alpha} Alpha.
          </Text>
        </Card>

        {/* Demo & Testing Controls */}
        <Card className="p-5">
          <Text className="text-[15px] font-bold text-slate-900 mb-1">
            Alat Uji Demo (Alpha & Reset)
          </Text>
          <Text className="text-[12.5px] text-slate-500 mb-4 leading-5">
            Gunakan tombol di bawah untuk menguji skenario otomatis Alpha jika
            siswa tidak melakukan scan QR hari ini, atau mengembalikan data awal.
          </Text>

          <View className="gap-2.5">
            <Button
              label={
                todayRecord
                  ? `Hari Ini Sudah Tercatat (${todayRecord.status.toUpperCase()})`
                  : 'Simulasikan Alpha Hari Ini'
              }
              variant="secondary"
              disabled={Boolean(todayRecord)}
              leftIcon={<AlertTriangle size={16} color="#DC2626" />}
              onPress={() => {
                simulateAlphaToday();
                setFeedback('Simulasi Alpha hari ini berhasil dicatat.');
              }}
            />

            <Button
              label="Muat Ulang Data Preview Lokal"
              variant="outline"
              leftIcon={<RefreshCw size={16} color="#334155" />}
              onPress={async () => {
                await resetDemoData();
                setFeedback('Data preview lokal berhasil dimuat ulang.');
              }}
            />

            {feedback ? (
              <Text className="text-[12.5px] text-[#2563EB] font-medium mt-1">
                {feedback}
              </Text>
            ) : null}
          </View>
        </Card>

        <Button
          label="Keluar dari HelloSense"
          variant="destructive"
          leftIcon={<LogOut size={17} color="#FFFFFF" />}
          onPress={() => {
            logout();
            router.replace('/(auth)/login');
          }}
        />
      </View>
    </ScrollView>
  );
}
