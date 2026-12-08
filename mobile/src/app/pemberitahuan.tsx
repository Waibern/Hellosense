import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  Info,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';

export default function PemberitahuanScreen() {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAttendance();

  return (
    <HoverUpPage>
      <ScrollView className="flex-1 bg-white" showsVerticalScrollIndicator={false}>
      <TopGradientHeader intensity="soft">
        <View className="px-5 pb-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => router.back()}
              className="w-9 h-9 rounded-full bg-white/85 border border-slate-200 items-center justify-center"
            >
              <ArrowLeft size={18} color="#0F172A" />
            </Pressable>
            <View>
              <Text className="text-[20px] font-bold text-slate-900 tracking-tight">
                Pemberitahuan
              </Text>
              <Text className="text-[12.5px] text-slate-500">
                {unreadCount > 0
                  ? `${unreadCount} belum dibaca`
                  : 'Semua sudah dibaca'}
              </Text>
            </View>
          </View>

          {unreadCount > 0 ? (
            <Pressable
              onPress={markAllNotificationsRead}
              className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]"
            >
              <CheckCheck size={14} color="#2563EB" />
              <Text className="text-[12px] font-semibold text-[#1D4ED8]">
                Baca Semua
              </Text>
            </Pressable>
          ) : null}
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-12 pt-2 gap-3">
        {notifications.map((notif) => {
          const isAlpha = notif.type === 'alpha';
          const isWarn = notif.type === 'warning';
          const isSuccess = notif.type === 'success';
          const iconColor = isAlpha
            ? '#DC2626'
            : isWarn
            ? '#D97706'
            : isSuccess
            ? '#16A34A'
            : '#2563EB';
          const iconBg = isAlpha
            ? 'bg-red-50'
            : isWarn
            ? 'bg-amber-50'
            : isSuccess
            ? 'bg-emerald-50'
            : 'bg-[#EFF6FF]';

          return (
            <Pressable
              key={notif.id}
              onPress={() => markNotificationRead(notif.id)}
            >
              <Card
                className={`p-4 flex-row items-start gap-3 ${
                  !notif.read ? 'border-[#BFDBFE] bg-[#EFF6FF]/35' : ''
                }`}
              >
                <View
                  className={`w-10 h-10 rounded-full ${iconBg} items-center justify-center mt-0.5`}
                >
                  {isAlpha ? (
                    <AlertTriangle size={18} color={iconColor} />
                  ) : isSuccess ? (
                    <CheckCircle2 size={18} color={iconColor} />
                  ) : (
                    <Info size={18} color={iconColor} />
                  )}
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-[14.5px] font-bold text-slate-900 flex-1">
                      {notif.title}
                    </Text>
                    <Text className="text-[11px] text-slate-400">
                      {notif.dateLabel}
                    </Text>
                  </View>
                  <Text className="text-[13px] text-slate-600 mt-1 leading-5">
                    {notif.subtitle}
                  </Text>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
    </HoverUpPage>
  );
}
