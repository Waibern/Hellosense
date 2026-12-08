import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarCheck,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  QrCode,
  ShieldAlert,
} from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { Button } from '@/components/ui/Button';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { Input } from '@/components/ui/Input';
import { LogoHelloSense } from '@/components/ui/LogoHelloSense';
import { useAttendance } from '@/context/AttendanceContext';

const SLIDES = [
  {
    id: 'qr',
    badge: 'QR Attendance System',
    title: 'Scan QR Masuk Sekejap',
    desc: 'Arahkan kamera ke titik QR Main Gate sekolah untuk mencatat kehadiranmu secara real-time.',
    colors: ['#1D4ED8', '#3B82F6', '#93C5FD'] as const,
    icon: QrCode,
  },
  {
    id: 'alpha',
    badge: 'Smart Alpha Guard',
    title: 'Pantau Kehadiran & Bebas Alpha',
    desc: 'Pengingat otomatis sebelum batas jam masuk serta ajukan Izin atau Sakit langsung dari aplikasi.',
    colors: ['#0284C7', '#38BDF8', '#BAE6FD'] as const,
    icon: ShieldAlert,
  },
  {
    id: 'calendar',
    badge: 'Kalender & Rekap',
    title: 'Riwayat Presensi Selalu Rapi',
    desc: 'Lihat rekap Hadir, Izin, Sakit, dan Alpha dalam kalender bulanan yang bersih.',
    colors: ['#2563EB', '#60A5FA', '#DBEAFE'] as const,
    icon: CalendarCheck,
  },
];

const SCREEN_W = Dimensions.get('window').width;
const CARD_W = Math.min(SCREEN_W - 48, 380);

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, sendPasswordReset } = useAttendance();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [infoVisible, setInfoVisible] = useState(false);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.ok) {
        setError(res.error || 'Gagal login.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <HoverUpPage>
    <View className="flex-1 bg-white">
      <LinearGradient
        colors={['#DBEAFE', '#EFF6FF', '#FFFFFF']}
        locations={[0, 0.35, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 280 }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{
            paddingTop: Math.max(insets.top + 12, 24),
            paddingBottom: Math.max(insets.bottom + 24, 32),
            paddingHorizontal: 24,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar */}
          <View className="flex-row items-center justify-between mb-6">
            <LogoHelloSense size={30} />
            <Pressable
              onPress={() => setInfoVisible(true)}
              className="w-9 h-9 rounded-full bg-white/90 border border-slate-200 items-center justify-center"
              accessibilityLabel="Informasi HelloSense"
            >
              <Info size={18} color="#1E293B" />
            </Pressable>
          </View>

          {/* Hero Carousel (mirrors reference) */}
          <View className="items-center">
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={{ width: CARD_W }}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / CARD_W);
                setSlideIndex(idx);
              }}
            >
              {SLIDES.map((slide) => {
                const IconComp = slide.icon;
                return (
                  <View key={slide.id} style={{ width: CARD_W }}>
                    <LinearGradient
                      colors={slide.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        height: 196,
                        borderRadius: 24,
                        padding: 20,
                        justifyContent: 'space-between',
                        overflow: 'hidden',
                      }}
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="bg-white/25 px-3 py-1 rounded-full">
                          <Text className="text-[11px] font-semibold text-white">
                            {slide.badge}
                          </Text>
                        </View>
                        <View className="w-11 h-11 rounded-2xl bg-white/25 items-center justify-center">
                          <IconComp size={24} color="#FFFFFF" />
                        </View>
                      </View>
                      <View>
                        <Text className="text-[19px] font-bold text-white leading-6">
                          {slide.title}
                        </Text>
                        <Text className="text-[12.5px] text-white/90 mt-1.5 leading-4">
                          {slide.desc}
                        </Text>
                      </View>
                    </LinearGradient>
                  </View>
                );
              })}
            </ScrollView>

            {/* Pagination dots */}
            <View className="flex-row items-center gap-2 mt-4 mb-6">
              {SLIDES.map((s, idx) => {
                const active = idx === slideIndex;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      scrollRef.current?.scrollTo({
                        x: idx * CARD_W,
                        animated: true,
                      });
                      setSlideIndex(idx);
                    }}
                    className={
                      active
                        ? 'w-6 h-2 rounded-full bg-[#2563EB]'
                        : 'w-2 h-2 rounded-full bg-slate-200'
                    }
                  />
                );
              })}
            </View>
          </View>

          {/* Headline matching reference */}
          <View className="items-center mb-7">
            <Text className="text-[24px] font-bold text-slate-900 text-center leading-8 tracking-tight">
              Presensi <Text className="text-[#2563EB]">kapan saja,</Text>
              {'\n'}dan <Text className="text-[#2563EB]">dimana saja</Text>
            </Text>
            <Text className="text-[13.5px] text-slate-500 text-center mt-2">
              Dengan HelloSense presensi QR menjadi lebih mudah
            </Text>
          </View>

          {/* Form Inputs */}
          <View className="gap-3.5">
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="E-mail"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={18} color="#64748B" />}
            />

            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry={!showPassword}
              leftIcon={<Lock size={18} color="#64748B" />}
              rightElement={
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={8}
                >
                  {showPassword ? (
                    <EyeOff size={18} color="#64748B" />
                  ) : (
                    <Eye size={18} color="#64748B" />
                  )}
                </Pressable>
              }
            />

            <View className="flex-row items-center justify-between px-1">
              {error ? (
                <Text className="text-[12.5px] text-red-600 font-medium flex-1 mr-2">
                  {error}
                </Text>
              ) : (
                <View />
              )}
              <Pressable
                onPress={() => {
                  setResetSent(false);
                  setForgotVisible(true);
                }}
              >
                <Text className="text-[12.5px] font-semibold text-[#2563EB]">
                  Lupa Password?
                </Text>
              </Pressable>
            </View>

            <Button
              label={submitting ? 'Memproses...' : 'Login'}
              size="lg"
              className="mt-2"
              disabled={submitting}
              onPress={handleLogin}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Info Modal */}
      <BottomSheetModal
        visible={infoVisible}
        onClose={() => setInfoVisible(false)}
      >
        <Text className="text-[20px] font-bold text-slate-900">
          Tentang HelloSense
        </Text>
        <Text className="text-[14px] text-slate-500 mt-1.5 leading-5">
          HelloSense adalah aplikasi presensi siswa berbasis scan QR Code dengan
          pemantauan kehadiran otomatis.
        </Text>
        <View className="mt-4 gap-3 bg-[#EFF6FF] rounded-2xl p-4 border border-[#DBEAFE]">
          <Text className="text-[13px] font-semibold text-[#1E3A8A]">
            Aturan Presensi Siswa:
          </Text>
          <Text className="text-[13px] text-slate-700 leading-5">
            • Scan QR Masuk sebelum bel 07:00 WIB agar tercatat Hadir tepat waktu.
            {'\n'}• Lewat 12:00 WIB tanpa scan QR maupun pengajuan Izin/Sakit
            otomatis tercatat sebagai Alpha.
            {'\n'}• Gunakan menu Izin & Sakit jika berhalangan hadir.
          </Text>
        </View>
        <Button
          label="Mengerti"
          className="mt-5"
          onPress={() => setInfoVisible(false)}
        />
      </BottomSheetModal>

      {/* Lupa Password Modal */}
      <BottomSheetModal
        visible={forgotVisible}
        onClose={() => setForgotVisible(false)}
      >
        <Text className="text-[20px] font-bold text-slate-900">
          Reset Password
        </Text>
        <Text className="text-[13.5px] text-slate-500 mt-1 mb-4">
          Masukkan email akun HelloSense Anda untuk menerima tautan pemulihan.
        </Text>
        <Input
          value={resetEmail}
          onChangeText={setResetEmail}
          placeholder="nama@school.edu"
          keyboardType="email-address"
          autoCapitalize="none"
          leftIcon={<Mail size={18} color="#64748B" />}
        />
        {resetError ? (
          <View className="mt-3 p-3.5 rounded-2xl bg-red-50 border border-red-200">
            <Text className="text-[13px] font-medium text-red-700">
              {resetError}
            </Text>
          </View>
        ) : null}
        {resetSent ? (
          <View className="mt-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
            <Text className="text-[13px] font-medium text-emerald-700">
              Tautan reset password telah dikirim ke {resetEmail}.
            </Text>
          </View>
        ) : null}
        <Button
          label={resetSent ? 'Tutup' : 'Kirim Tautan Reset'}
          className="mt-4"
          onPress={async () => {
            if (resetSent) {
              setForgotVisible(false);
              return;
            }
            setResetError('');
            const res = await sendPasswordReset(resetEmail);
            if (res.ok) {
              setResetSent(true);
            } else {
              setResetError(res.error || 'Gagal mengirim tautan reset.');
            }
          }}
        />
      </BottomSheetModal>
    </View>
    </HoverUpPage>
  );
}
