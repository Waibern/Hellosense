import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  Info,
  QrCode,
  Stethoscope,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useFloatingTabBarClearance } from '@/components/ui/FloatingPillTabBar';
import { LogoHelloSense } from '@/components/ui/LogoHelloSense';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';
import {
  formatDateKey,
  formatIndonesianDate,
  formatWibTime,
} from '@/lib/attendance-engine';

const MONTH_SHORT_ID = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MEI',
  'JUN',
  'JUL',
  'AGU',
  'SEP',
  'OKT',
  'NOV',
  'DES',
];

export default function HomeScreen() {
  const router = useRouter();
  const bottomClearance = useFloatingTabBarClearance();
  const {
    user,
    policy,
    todayRecord,
    leaves,
    notifications,
    unreadCount,
    summaryThisMonth,
    markNotificationRead,
  } = useAttendance();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(id);
  }, []);

  const todayKey = formatDateKey(now);
  const pendingLeaveToday = leaves.find(
    (lv) =>
      lv.status === 'Menunggu' &&
      todayKey >= lv.startDate &&
      todayKey <= lv.endDate
  );

  const hasCheckedIn = Boolean(todayRecord?.checkInTime);
  const isLeaveToday =
    todayRecord?.status === 'izin' || todayRecord?.status === 'sakit';
  const isAlphaToday = todayRecord?.status === 'alpha';

  const ctaLabel = isLeaveToday
    ? `Status: ${todayRecord?.status === 'izin' ? 'Izin' : 'Sakit'}`
    : isAlphaToday
    ? 'Tercatat Alpha Hari Ini'
    : pendingLeaveToday
    ? 'Izin/Sakit Menunggu Persetujuan'
    : hasCheckedIn
    ? `Sudah Absen Masuk (${todayRecord?.checkInTime})`
    : 'Absen Masuk';

  const quickActions = [
    {
      label: 'Scan QR',
      icon: QrCode,
      onPress: () => router.push('/scanner'),
    },
    {
      label: 'Izin & Sakit',
      icon: Stethoscope,
      onPress: () => router.push('/izin-sakit'),
    },
    {
      label: 'Kalender',
      icon: CalendarDays,
      onPress: () => router.push('/(tabs)/kalender'),
    },
    {
      label: 'Riwayat',
      icon: ClipboardList,
      onPress: () => router.push('/(tabs)/riwayat'),
    },
  ];

  const presentCount = String(
    summaryThisMonth.hadir + summaryThisMonth.terlambat
  ).padStart(2, '0');
  const alphaCount = String(summaryThisMonth.alpha).padStart(2, '0');
  const leaveCount = String(
    summaryThisMonth.izin + summaryThisMonth.sakit
  ).padStart(2, '0');
  const monthTag = MONTH_SHORT_ID[now.getMonth()];

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerStyle={{ paddingBottom: bottomClearance }}
      showsVerticalScrollIndicator={false}
      bounces
    >
      {/* Original Top White + Blue-to-White Gradient Hero */}
      <TopGradientHeader intensity="hero">
        <View className="px-5 pb-9">
          {/* App Brand + Notification Bell */}
          <View className="flex-row items-center justify-between mb-6">
            <LogoHelloSense tone="light" size={28} />
            <Pressable
              onPress={() => router.push('/pemberitahuan')}
              className="w-10 h-10 rounded-full bg-white/20 border border-white/30 items-center justify-center"
              accessibilityLabel="Pemberitahuan"
            >
              <Bell size={20} color="#FFFFFF" />
              {unreadCount > 0 ? (
                <View className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 border border-white" />
              ) : null}
            </Pressable>
          </View>

          {/* Profile Info + Live WIB Clock */}
          <View className="flex-row items-center justify-between mb-5">
            <Pressable
              onPress={() => router.push('/(tabs)/profil')}
              className="flex-row items-center gap-3 flex-1 pr-2"
            >
              <Avatar
                initials={user.avatarInitials}
                gender={user.gender}
                portraitSeed={user.portraitSeed}
                size={46}
              />
              <View className="flex-1">
                <Text
                  className="text-[16px] font-bold text-white"
                  numberOfLines={1}
                >
                  {user.name}
                </Text>
                <Text className="text-[12.5px] text-blue-50" numberOfLines={1}>
                  {user.role}
                </Text>
              </View>
            </Pressable>

            <View className="items-end">
              <Text
                className="text-[19px] font-bold text-white"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatWibTime(now)}
              </Text>
              <Text className="text-[11.5px] text-blue-50 mt-0.5">
                {formatIndonesianDate(now)}
              </Text>
            </View>
          </View>

          {/* Attendance CTA Bar */}
          <View className="flex-row items-center gap-3">
            <View className="w-12 h-12 rounded-2xl bg-white/95 items-center justify-center border border-blue-100">
              <FileCheck2 size={22} color="#1D4ED8" />
            </View>
            <Pressable
              onPress={() => {
                if (isLeaveToday || isAlphaToday || pendingLeaveToday) {
                  router.push('/izin-sakit');
                } else if (hasCheckedIn) {
                  router.push('/(tabs)/riwayat');
                } else {
                  router.push('/scanner');
                }
              }}
              className="flex-1 h-12 rounded-full bg-[#2563EB] border border-white/40 items-center justify-center flex-row gap-2 px-4 active:opacity-85"
              style={{
                shadowColor: '#1E3A8A',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.22,
                shadowRadius: 12,
                elevation: 5,
              }}
            >
              <QrCode size={18} color="#FFFFFF" />
              <Text className="text-[15px] font-bold text-white">
                {ctaLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </TopGradientHeader>

      {/* Rounded White Body Sheet */}
      <View className="bg-white rounded-t-[28px] -mt-5 pt-6 px-5 pb-4">
        {/* Today's Status / Alpha Alert Strip */}
        <Card className="p-4 mb-6 bg-slate-50/70 border-slate-200/80">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                Status Hari Ini
              </Text>
              <Text className="text-[14.5px] font-semibold text-slate-900 mt-1">
                {todayRecord
                  ? todayRecord.checkInTime
                    ? `Masuk ${todayRecord.checkInTime} • ${todayRecord.qrLocation || 'Main Gate QR A1'}`
                    : todayRecord.note || 'Tercatat di sistem'
                  : pendingLeaveToday
                  ? `Pengajuan ${pendingLeaveToday.type === 'izin' ? 'Izin' : 'Sakit'} menunggu persetujuan`
                  : `Belum scan QR masuk hari ini (Batas Alpha ${policy.alphaCutoff} WIB)`}
              </Text>
            </View>
            {todayRecord ? (
              <StatusBadge status={todayRecord.status} />
            ) : pendingLeaveToday ? (
              <View className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200">
                <Text className="text-[11.5px] font-semibold text-amber-700">
                  Menunggu
                </Text>
              </View>
            ) : (
              <View className="px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]">
                <Text className="text-[11.5px] font-semibold text-[#1D4ED8]">
                  Menunggu QR
                </Text>
              </View>
            )}
          </View>

          {summaryThisMonth.alpha > 0 ? (
            <Pressable
              onPress={() => router.push('/(tabs)/riwayat')}
              className="mt-3 pt-3 border-t border-slate-200/80 flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-2 flex-1">
                <AlertTriangle size={15} color="#DC2626" />
                <Text className="text-[12.5px] font-medium text-red-600">
                  Terdapat {summaryThisMonth.alpha} hari Alpha bulan ini
                </Text>
              </View>
              <ChevronRight size={16} color="#DC2626" />
            </Pressable>
          ) : null}
        </Card>

        {/* 4 Quick Action Icons */}
        <View className="flex-row justify-between mb-7">
          {quickActions.map((item) => {
            const IconComp = item.icon;
            return (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                className="items-center w-[23%] active:opacity-75"
              >
                <View className="w-14 h-14 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] items-center justify-center mb-2">
                  <IconComp size={24} color="#2563EB" />
                </View>
                <Text
                  className="text-[12px] font-semibold text-slate-700 text-center"
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Attendance for this Month (Replaces Artikel Section) */}
        <View className="mb-7">
          <View className="flex-row items-center justify-between mb-3.5">
            <Text className="text-[17px] font-bold text-slate-900 tracking-tight">
              Attendance for this Month
            </Text>

            <Pressable
              onPress={() => router.push('/(tabs)/kalender')}
              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#93C5FD] bg-[#EFF6FF]/60"
            >
              <Text className="text-[12px] font-bold text-[#1D4ED8]">
                {monthTag}
              </Text>
              <Calendar size={14} color="#1D4ED8" />
            </Pressable>
          </View>

          <View className="flex-row justify-between gap-2.5">
            <Pressable
              onPress={() => router.push('/(tabs)/riwayat')}
              className="flex-1 rounded-2xl bg-emerald-50/75 border border-emerald-200/70 overflow-hidden active:opacity-85"
            >
              <View className="h-1 bg-emerald-600 w-full" />
              <View className="p-3.5 justify-between min-h-[82px]">
                <Text className="text-[12.5px] font-semibold text-slate-800">
                  Present
                </Text>
                <Text
                  className="text-[22px] font-bold text-emerald-700 self-end mt-2"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {presentCount}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/riwayat')}
              className="flex-1 rounded-2xl bg-red-50/75 border border-red-200/70 overflow-hidden active:opacity-85"
            >
              <View className="h-1 bg-red-600 w-full" />
              <View className="p-3.5 justify-between min-h-[82px]">
                <Text className="text-[12.5px] font-semibold text-slate-800">
                  Alpha
                </Text>
                <Text
                  className="text-[22px] font-bold text-red-600 self-end mt-2"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {alphaCount}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push('/izin-sakit')}
              className="flex-1 rounded-2xl bg-amber-50/80 border border-amber-200/70 overflow-hidden active:opacity-85"
            >
              <View className="h-1 bg-amber-500 w-full" />
              <View className="p-3.5 justify-between min-h-[82px]">
                <Text className="text-[12.5px] font-semibold text-slate-800">
                  Izin / Sakit
                </Text>
                <Text
                  className="text-[22px] font-bold text-amber-600 self-end mt-2"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {leaveCount}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* Pemberitahuan Section */}
        <View>
          <View className="flex-row items-end justify-between mb-3.5">
            <View>
              <Text className="text-[18px] font-bold text-slate-900 tracking-tight">
                Pemberitahuan
              </Text>
              <Text className="text-[12.5px] text-slate-500 mt-0.5">
                Daftar pemberitahuan terbaru
              </Text>
            </View>
            <Pressable onPress={() => router.push('/pemberitahuan')}>
              <Text className="text-[13px] font-semibold text-[#2563EB]">
                Lihat Semua
              </Text>
            </Pressable>
          </View>

          <Card className="divide-y divide-slate-100 overflow-hidden">
            {notifications.slice(0, 4).map((notif) => {
              const iconColor =
                notif.type === 'alpha'
                  ? '#DC2626'
                  : notif.type === 'warning'
                  ? '#D97706'
                  : notif.type === 'success'
                  ? '#16A34A'
                  : '#2563EB';
              const iconBg =
                notif.type === 'alpha'
                  ? 'bg-red-50'
                  : notif.type === 'warning'
                  ? 'bg-amber-50'
                  : notif.type === 'success'
                  ? 'bg-emerald-50'
                  : 'bg-[#EFF6FF]';

              return (
                <Pressable
                  key={notif.id}
                  onPress={() => {
                    markNotificationRead(notif.id);
                    router.push('/pemberitahuan');
                  }}
                  className="flex-row items-center p-4 gap-3 active:bg-slate-50"
                >
                  <View
                    className={`w-10 h-10 rounded-full ${iconBg} items-center justify-center`}
                  >
                    {notif.type === 'alpha' ? (
                      <AlertTriangle size={18} color={iconColor} />
                    ) : (
                      <Info size={18} color={iconColor} />
                    )}
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Text
                        className="text-[14px] font-semibold text-slate-900 flex-1"
                        numberOfLines={1}
                      >
                        {notif.title}
                      </Text>
                      {!notif.read ? (
                        <View className="w-2 h-2 rounded-full bg-[#2563EB]" />
                      ) : null}
                    </View>
                    <Text
                      className="text-[12.5px] text-slate-500 mt-0.5"
                      numberOfLines={1}
                    >
                      {notif.subtitle}
                    </Text>
                  </View>
                  <Text className="text-[11px] text-slate-400">
                    {notif.dateLabel}
                  </Text>
                </Pressable>
              );
            })}
          </Card>
        </View>
      </View>
    </ScrollView>
  );
}
