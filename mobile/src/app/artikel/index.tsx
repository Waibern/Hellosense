import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { TopGradientHeader } from '@/components/ui/TopGradientHeader';
import { useAttendance } from '@/context/AttendanceContext';

export default function ArtikelListScreen() {
  const router = useRouter();
  const { articles } = useAttendance();

  return (
    <HoverUpPage>
      <ScrollView className="flex-1 bg-white" showsVerticalScrollIndicator={false}>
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
              Artikel Sekolah
            </Text>
            <Text className="text-[12.5px] text-slate-500">
              Informasi &amp; panduan terbaru untuk siswa
            </Text>
          </View>
        </View>
      </TopGradientHeader>

      <View className="px-5 pb-12 pt-2 gap-4">
        {articles.map((art) => (
          <Pressable
            key={art.id}
            onPress={() => router.push(`/artikel/${art.id}`)}
            className="active:opacity-90"
          >
            <Card className="overflow-hidden">
              <LinearGradient
                colors={[art.accentColor, '#60A5FA', '#DBEAFE']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  height: 128,
                  padding: 16,
                  justifyContent: 'space-between',
                }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="bg-white/25 px-3 py-1 rounded-full">
                    <Text className="text-[11px] font-semibold text-white">
                      {art.category}
                    </Text>
                  </View>
                  <Sparkles size={18} color="#FFFFFF" />
                </View>
                <View className="flex-row items-center gap-1.5">
                  <BookOpen size={14} color="#FFFFFF" />
                  <Text className="text-[11.5px] font-medium text-white">
                    {art.readMinutes} menit baca
                  </Text>
                </View>
              </LinearGradient>

              <View className="p-4">
                <Text className="text-[16px] font-bold text-slate-900 leading-6">
                  {art.title}
                </Text>
                <Text
                  className="text-[13px] text-slate-500 mt-1.5 leading-5"
                  numberOfLines={2}
                >
                  {art.summary}
                </Text>
                <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-slate-100">
                  <Text className="text-[12px] text-slate-400">
                    {art.dateLabel}
                  </Text>
                  <Text className="text-[12px] font-semibold text-[#2563EB]">
                    By {art.author}
                  </Text>
                </View>
              </View>
            </Card>
          </Pressable>
        ))}
      </View>
    </ScrollView>
    </HoverUpPage>
  );
}
