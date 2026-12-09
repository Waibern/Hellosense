import { useRouter } from 'expo-router';
import {
  Clock,
  LogOut,
  Mail,
  QrCode,
  ShieldCheck,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useFloatingTabBarClearance } from '@/components/ui/FloatingPillTabBar';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';

export default function ProfilScreen() {
  const router = useRouter();
  const bottomClearance = useFloatingTabBarClearance();
  const {
    user,
    policy,
    summaryThisMonth,
    logout,
    demoNow,
    effectiveNow,
    setDemoNow,
  } = useAttendance();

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
            <Avatar
              initials={user.avatarInitials}
              gender={user.gender}
              portraitSeed={user.portraitSeed}
              size={58}
            />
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
                Gerbang Presensi: {policy.gateName} ({policy.qrMode})
              </Text>
            </View>
          </View>
        </Card>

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

        <Card className="p-4 mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
              Mode Presentasi (Demo Clock)
            </Text>
            <Text className="text-[11.5px] font-semibold text-[#2563EB]">
              {demoNow
                ? `${String(demoNow.getHours()).padStart(2, '0')}:${String(
                    demoNow.getMinutes()
                  ).padStart(2, '0')} • ${demoNow.toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                  })}`
                : 'Waktu Asli (Live)'}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2 mt-1">
            {[
              {
                label: '06:50 Tepat',
                onPress: () => {
                  const next = new Date(effectiveNow);
                  next.setHours(6, 50, 0, 0);
                  setDemoNow(next);
                },
              },
              {
                label: '07:20 Terlambat',
                onPress: () => {
                  const next = new Date(effectiveNow);
                  next.setHours(7, 20, 0, 0);
                  setDemoNow(next);
                },
              },
              {
                label: '12:05 Alpha',
                onPress: () => {
                  const next = new Date(effectiveNow);
                  next.setHours(12, 5, 0, 0);
                  setDemoNow(next);
                },
              },
              {
                label: '-1 Hari',
                onPress: () => {
                  const next = new Date(effectiveNow);
                  next.setDate(next.getDate() - 1);
                  setDemoNow(next);
                },
              },
              {
                label: '+1 Hari',
                onPress: () => {
                  const next = new Date(effectiveNow);
                  next.setDate(next.getDate() + 1);
                  setDemoNow(next);
                },
              },
              {
                label: 'Reset Live',
                onPress: () => setDemoNow(null),
              },
            ].map((item) => (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                className="px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 active:bg-blue-50"
              >
                <Text className="text-[12px] font-semibold text-slate-700">
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Button
          label="Keluar dari HelloSense"
          variant="destructive"
          leftIcon={<LogOut size={17} color="#FFFFFF" />}
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}
        />
      </View>
    </ScrollView>
  );
}
