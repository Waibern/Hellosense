import { useRouter } from 'expo-router';
import {
  Clock,
  LogOut,
  Mail,
  QrCode,
  ShieldCheck,
} from 'lucide-react-native';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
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
