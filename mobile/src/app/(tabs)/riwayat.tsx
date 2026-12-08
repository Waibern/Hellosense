import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Clock,
  MapPin,
  PlusCircle,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useFloatingTabBarClearance } from '@/components/ui/FloatingPillTabBar';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';
import { formatIndonesianDate } from '@/lib/attendance-engine';
import type { AttendanceStatus } from '@/types/attendance';

type FilterType = 'semua' | AttendanceStatus;

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'Semua', value: 'semua' },
  { label: 'Hadir', value: 'hadir' },
  { label: 'Terlambat', value: 'terlambat' },
  { label: 'Izin', value: 'izin' },
  { label: 'Sakit', value: 'sakit' },
  { label: 'Alpha', value: 'alpha' },
];

export default function RiwayatScreen() {
  const router = useRouter();
  const bottomClearance = useFloatingTabBarClearance();
  const { records, summaryThisMonth } = useAttendance();
  const [filter, setFilter] = useState<FilterType>('semua');

  const filtered = useMemo(() => {
    if (filter === 'semua') return records;
    return records.filter((r) => r.status === filter);
  }, [records, filter]);

  const kpiCards = [
    {
      label: 'Hadir',
      count: summaryThisMonth.hadir + summaryThisMonth.terlambat,
      sub: `${summaryThisMonth.terlambat} terlambat`,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50/70 border-emerald-200/70',
    },
    {
      label: 'Izin',
      count: summaryThisMonth.izin,
      sub: 'Bulan ini',
      color: 'text-sky-600',
      bg: 'bg-sky-50/70 border-sky-200/70',
    },
    {
      label: 'Sakit',
      count: summaryThisMonth.sakit,
      sub: 'Bulan ini',
      color: 'text-violet-600',
      bg: 'bg-violet-50/70 border-violet-200/70',
    },
    {
      label: 'Alpha',
      count: summaryThisMonth.alpha,
      sub: 'Tanpa keterangan',
      color: 'text-red-600',
      bg: 'bg-red-50/70 border-red-200/70',
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerStyle={{ paddingBottom: bottomClearance }}
      showsVerticalScrollIndicator={false}
    >
      <TopGradientHeader intensity="soft">
        <View className="px-5 pb-4 flex-row items-center justify-between">
          <View>
            <Text className="text-[22px] font-bold text-slate-900 tracking-tight">
              Riwayat Presensi
            </Text>
            <Text className="text-[12.5px] text-slate-500 mt-0.5">
              Rekap kehadiran QR, Izin, Sakit & Alpha
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/izin-sakit')}
            className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2563EB]"
          >
            <PlusCircle size={15} color="#FFFFFF" />
            <Text className="text-[12px] font-semibold text-white">
              Izin/Sakit
            </Text>
          </Pressable>
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-4">
        {/* KPI 2x2 Grid */}
        <View className="flex-row flex-wrap justify-between gap-y-3 mb-5">
          {kpiCards.map((item) => (
            <View
              key={item.label}
              className={`w-[48.5%] rounded-2xl p-4 border ${item.bg}`}
            >
              <Text className="text-[12px] font-semibold text-slate-500">
                {item.label}
              </Text>
              <Text
                className={`text-[26px] font-bold mt-1 ${item.color}`}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {item.count}
              </Text>
              <Text className="text-[11px] text-slate-500 mt-0.5">
                {item.sub}
              </Text>
            </View>
          ))}
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
        >
          {FILTERS.map((f) => {
            const active = f.value === filter;
            return (
              <Pressable
                key={f.value}
                onPress={() => setFilter(f.value)}
                className={`px-4 py-2 rounded-full border ${
                  active
                    ? 'bg-[#2563EB] border-[#2563EB]'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Text
                  className={`text-[12.5px] font-semibold ${
                    active ? 'text-white' : 'text-slate-600'
                  }`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Attendance Log List */}
        <View className="gap-3">
          {filtered.length === 0 ? (
            <Card className="p-6 items-center">
              <Text className="text-[14px] text-slate-500">
                Tidak ada catatan untuk filter ini.
              </Text>
            </Card>
          ) : (
            filtered.map((rec) => (
              <Card key={rec.date} className="p-4">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[14.5px] font-bold text-slate-900">
                    {formatIndonesianDate(rec.date, true)}
                  </Text>
                  <StatusBadge status={rec.status} />
                </View>

                {rec.checkInTime ? (
                  <View className="flex-row items-center gap-2 mt-1">
                    <Clock size={14} color="#2563EB" />
                    <Text className="text-[13px] text-slate-700">
                      Masuk {rec.checkInTime}
                    </Text>
                  </View>
                ) : null}

                {rec.qrLocation ? (
                  <View className="flex-row items-center gap-2 mt-1">
                    <MapPin size={14} color="#64748B" />
                    <Text className="text-[12.5px] text-slate-500">
                      {rec.qrLocation}
                    </Text>
                  </View>
                ) : null}

                {rec.note ? (
                  <View className="flex-row items-start gap-2 mt-2 pt-2 border-t border-slate-100">
                    {rec.status === 'alpha' ? (
                      <AlertTriangle size={14} color="#DC2626" />
                    ) : null}
                    <Text
                      className={`text-[12.5px] flex-1 ${
                        rec.status === 'alpha'
                          ? 'text-red-600 font-medium'
                          : 'text-slate-500'
                      }`}
                    >
                      {rec.note}
                    </Text>
                  </View>
                ) : null}

                {rec.status === 'alpha' ? (
                  <Button
                    label="Ajukan Izin / Sakit"
                    variant="secondary"
                    size="sm"
                    className="mt-3 self-start"
                    onPress={() =>
                      router.push({
                        pathname: '/izin-sakit',
                        params: { date: rec.date },
                      })
                    }
                  />
                ) : null}
              </Card>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
