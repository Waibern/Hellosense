import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';

export default function ArtikelDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { articles } = useAttendance();

  const article = articles.find((a) => a.id === id) || articles[0];

  if (!article) {
    return (
      <View className="flex-1 bg-white items-center justify-center p-6">
        <Text className="text-slate-700 mb-4">Artikel tidak ditemukan.</Text>
        <Button label="Kembali" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <HoverUpPage>
      <ScrollView className="flex-1 bg-white" showsVerticalScrollIndicator={false}>
      <TopGradientHeader intensity="soft">
        <View className="px-5 pb-3 flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="w-9 h-9 rounded-full bg-white/85 border border-slate-200 items-center justify-center"
          >
            <ArrowLeft size={18} color="#0F172A" />
          </Pressable>
          <Text className="text-[16px] font-bold text-slate-900">
            Detail Artikel
          </Text>
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-12 pt-2">
        <LinearGradient
          colors={[article.accentColor, '#60A5FA', '#EFF6FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            height: 176,
            borderRadius: 24,
            padding: 20,
            justifyContent: 'space-between',
            marginBottom: 20,
          }}
        >
          <View className="bg-white/25 self-start px-3 py-1 rounded-full">
            <Text className="text-[11.5px] font-semibold text-white">
              {article.category}
            </Text>
          </View>
          <Text className="text-[20px] font-bold text-white leading-7">
            {article.title}
          </Text>
        </LinearGradient>

        <View className="flex-row flex-wrap items-center gap-4 mb-5 pb-4 border-b border-slate-100">
          <View className="flex-row items-center gap-1.5">
            <User size={14} color="#64748B" />
            <Text className="text-[12.5px] text-slate-600 font-medium">
              {article.author}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Calendar size={14} color="#64748B" />
            <Text className="text-[12.5px] text-slate-600">
              {article.dateLabel}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Clock size={14} color="#64748B" />
            <Text className="text-[12.5px] text-slate-600">
              {article.readMinutes} menit
            </Text>
          </View>
        </View>

        <View className="gap-4">
          {article.content.map((para, idx) => (
            <Text
              key={idx}
              className="text-[15px] text-slate-700 leading-7"
            >
              {para}
            </Text>
          ))}
        </View>
      </View>
    </ScrollView>
    </HoverUpPage>
  );
}
