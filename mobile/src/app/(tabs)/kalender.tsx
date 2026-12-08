import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { STATUS_META, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useFloatingTabBarClearance } from '@/components/ui/FloatingPillTabBar';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';
import {
  formatDateKey,
  formatIndonesianDate,
  formatMonthYear,
  isWorkday,
} from '@/lib/attendance-engine';

const WEEKDAYS = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export default function KalenderScreen() {
  const router = useRouter();
  const bottomClearance = useFloatingTabBarClearance();
  const { records } = useAttendance();

  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(() => formatDateKey(today));

  const recordMap = useMemo(() => {
    const map = new Map(records.map((r) => [r.date, r]));
    return map;
  }, [records]);

  const cells = useMemo<CalendarCell[]>(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay(); // 0 = Sunday ('M')
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const list: CalendarCell[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const d = new Date(viewYear, viewMonth - 1, dayNum);
      list.push({
        dateKey: formatDateKey(d),
        dayNumber: dayNum,
        inCurrentMonth: false,
      });
    }

    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(viewYear, viewMonth, dNum);
      list.push({
        dateKey: formatDateKey(d),
        dayNumber: dNum,
        inCurrentMonth: true,
      });
    }

    const trailing = (7 - (list.length % 7)) % 7;
    for (let t = 1; t <= trailing; t++) {
      const d = new Date(viewYear, viewMonth + 1, t);
      list.push({
        dateKey: formatDateKey(d),
        dayNumber: t,
        inCurrentMonth: false,
      });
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

  const selectedRecord = recordMap.get(selectedKey);
  const selectedIsWorkday = isWorkday(selectedKey);

  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerStyle={{ paddingBottom: bottomClearance }}
      showsVerticalScrollIndicator={false}
    >
      <TopGradientHeader intensity="soft">
        <View className="px-5 pb-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => router.push('/(tabs)')}
              className="w-9 h-9 rounded-full bg-white/80 border border-slate-200 items-center justify-center"
            >
              <X size={18} color="#0F172A" />
            </Pressable>
            <Text className="text-[22px] font-bold text-slate-900 tracking-tight">
              Kalender
            </Text>
          </View>
          <Pressable
            onPress={() => {
              const now = new Date();
              setViewYear(now.getFullYear());
              setViewMonth(now.getMonth());
              setSelectedKey(formatDateKey(now));
            }}
            className="px-3 py-1.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]"
          >
            <Text className="text-[12px] font-semibold text-[#1D4ED8]">
              Hari Ini
            </Text>
          </Pressable>
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-4">
        {/* Month Switcher (mirrors bottom-right reference) */}
        <View className="flex-row items-center justify-between py-4 px-2">
          <Pressable
            onPress={goPrevMonth}
            className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 items-center justify-center"
          >
            <ChevronLeft size={18} color="#334155" />
          </Pressable>
          <Text className="text-[17px] font-bold text-slate-900">
            {formatMonthYear(viewYear, viewMonth)}
          </Text>
          <Pressable
            onPress={goNextMonth}
            className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 items-center justify-center"
          >
            <ChevronRight size={18} color="#334155" />
          </Pressable>
        </View>

        {/* Weekday Headers */}
        <View className="flex-row mb-2">
          {WEEKDAYS.map((day, idx) => (
            <View key={`${day}-${idx}`} className="w-[14.28%] items-center py-2">
              <Text className="text-[12px] font-semibold text-slate-400">
                {day}
              </Text>
            </View>
          ))}
        </View>

        {/* Days Grid */}
        <View className="flex-row flex-wrap">
          {cells.map((cell) => {
            const rec = recordMap.get(cell.dateKey);
            const isSelected = cell.dateKey === selectedKey;
            const dotColor = rec ? STATUS_META[rec.status].dotColor : undefined;

            return (
              <Pressable
                key={cell.dateKey}
                onPress={() => setSelectedKey(cell.dateKey)}
                className="w-[14.28%] h-12 items-center justify-center"
              >
                <View
                  className={`w-9 h-9 rounded-full items-center justify-center ${
                    isSelected ? 'bg-[#2563EB]' : ''
                  }`}
                >
                  <Text
                    className={`text-[14px] ${
                      isSelected
                        ? 'font-bold text-white'
                        : cell.inCurrentMonth
                        ? 'font-medium text-slate-800'
                        : 'font-normal text-slate-300'
                    }`}
                  >
                    {cell.dayNumber}
                  </Text>
                </View>
                <View className="h-1.5 mt-0.5 items-center justify-center">
                  {dotColor ? (
                    <View
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* Legend */}
        <View className="flex-row flex-wrap items-center justify-center gap-4 mt-4 pt-4 border-t border-slate-100">
          {(['hadir', 'terlambat', 'izin', 'sakit', 'alpha'] as const).map(
            (st) => (
              <View key={st} className="flex-row items-center gap-1.5">
                <View
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: STATUS_META[st].dotColor }}
                />
                <Text className="text-[11.5px] font-medium text-slate-600">
                  {STATUS_META[st].label}
                </Text>
              </View>
            )
          )}
        </View>

        {/* Selected Day Attendance Detail */}
        <Card className="p-5 mt-5 bg-slate-50/60">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1 pr-2">
              <Text className="text-[12px] font-semibold text-slate-400 uppercase tracking-wider">
                Detail Tanggal
              </Text>
              <Text className="text-[16px] font-bold text-slate-900 mt-0.5">
                {formatIndonesianDate(selectedKey, true)}
              </Text>
            </View>
            {selectedRecord ? (
              <StatusBadge status={selectedRecord.status} />
            ) : (
              <View className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200">
                <Text className="text-[11.5px] font-semibold text-slate-600">
                  {selectedIsWorkday ? 'Belum Ada Data' : 'Hari Libur'}
                </Text>
              </View>
            )}
          </View>

          {selectedRecord ? (
            <View className="gap-2 pt-2 border-t border-slate-200/70">
              {selectedRecord.checkInTime ? (
                <View className="flex-row items-center gap-2">
                  <Clock size={15} color="#2563EB" />
                  <Text className="text-[13.5px] text-slate-700">
                    Masuk: {selectedRecord.checkInTime}
                  </Text>
                </View>
              ) : null}

              {selectedRecord.qrLocation ? (
                <View className="flex-row items-center gap-2">
                  <MapPin size={15} color="#2563EB" />
                  <Text className="text-[13.5px] text-slate-700">
                    {selectedRecord.qrLocation}
                  </Text>
                </View>
              ) : null}

              {selectedRecord.note ? (
                <Text className="text-[13px] text-slate-600 leading-5 mt-1">
                  {selectedRecord.note}
                </Text>
              ) : null}

              {selectedRecord.status === 'alpha' ? (
                <Button
                  label="Ajukan Izin / Sakit untuk Tanggal Ini"
                  variant="secondary"
                  size="sm"
                  className="mt-2 self-start"
                  onPress={() =>
                    router.push({
                      pathname: '/izin-sakit',
                      params: { date: selectedKey },
                    })
                  }
                />
              ) : null}
            </View>
          ) : selectedIsWorkday ? (
            <View className="pt-2 border-t border-slate-200/70">
              <Text className="text-[13px] text-slate-500 mb-3">
                Belum ada catatan presensi pada tanggal ini. Anda dapat
                melakukan scan QR atau mengajukan Izin/Sakit.
              </Text>
              <View className="flex-row gap-2.5">
                <Button
                  label="Scan QR"
                  size="sm"
                  onPress={() => router.push('/scanner')}
                />
                <Button
                  label="Izin / Sakit"
                  variant="outline"
                  size="sm"
                  onPress={() =>
                    router.push({
                      pathname: '/izin-sakit',
                      params: { date: selectedKey },
                    })
                  }
                />
              </View>
            </View>
          ) : (
            <Text className="text-[13px] text-slate-500 pt-2 border-t border-slate-200/70">
              Akhir pekan — tidak ada jadwal presensi wajib.
            </Text>
          )}
        </Card>
      </View>
    </ScrollView>
  );
}
