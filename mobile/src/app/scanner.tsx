import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flashlight,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/ui/Badge';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { Button } from '@/components/ui/Button';
import { HoverUpPage } from '@/components/ui/HoverUpPage';
import { useAttendance, type ScanQrResult } from '@/context/AttendanceContext';
import { formatIndonesianDate } from '@/lib/attendance-engine';

const SCAN_FRAME_SIZE = 256;
const SCAN_CORNER_RADIUS = 24;

export default function ScannerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { scanQrAttendance, policy, todayRecord, user } = useAttendance();
  const [permission, requestPermission] = useCameraPermissions();
  const reducedMotion = useReducedMotion();

  const [torchOn, setTorchOn] = useState(false);
  const [scanLocked, setScanLocked] = useState(false);
  const scanLockRef = useRef(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanError, setScanError] = useState('');
  const [resultModal, setResultModal] = useState<ScanQrResult | null>(null);

  const beamY = useSharedValue(16);

  const hasPermission = Boolean(permission?.granted);
  const cameraActive = hasPermission && Platform.OS !== 'web';
  const permissionDeniedForever =
    Platform.OS !== 'web' && permission !== null && !permission.granted && !permission.canAskAgain;

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!cameraActive || submitting || scanLocked || reducedMotion) {
      cancelAnimation(beamY);
      beamY.set(SCAN_FRAME_SIZE / 2);
      return;
    }

    beamY.set(18);
    beamY.set(
      withRepeat(
        withSequence(
          withTiming(SCAN_FRAME_SIZE - 20, {
            duration: 1650,
            easing: Easing.inOut(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          }),
          withTiming(18, {
            duration: 1650,
            easing: Easing.inOut(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          })
        ),
        -1,
        false
      )
    );
  }, [cameraActive, submitting, scanLocked, reducedMotion, beamY]);

  const beamStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: beamY.get() }],
  }));

  const unlockScanner = () => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    scanLockRef.current = false;
    setScanLocked(false);
    setScanError('');
  };

  const handleQrValue = async (rawData: string) => {
    if (scanLockRef.current || scanLocked || submitting) return;
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    scanLockRef.current = true;
    setScanLocked(true);
    setSubmitting(true);
    setScanError('');

    try {
      const res = await scanQrAttendance(rawData);
      if (res.success && res.record) {
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        }
        setResultModal(res);
      } else {
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error
          ).catch(() => {});
        }
        setScanError(res.error || 'QR Code tidak valid.');
        retryTimerRef.current = setTimeout(() => {
          scanLockRef.current = false;
          setScanLocked(false);
        }, 2000);
      }
    } catch {
      setScanError('Gagal memproses scan QR. Silakan coba pindai ulang.');
      retryTimerRef.current = setTimeout(() => {
        scanLockRef.current = false;
        setScanLocked(false);
      }, 2000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setResultModal(null);
    unlockScanner();
    router.back();
  };

  return (
    <HoverUpPage className="bg-slate-950">
      <StatusBar style="light" animated />
      <View className="flex-1 bg-slate-950">
        {cameraActive ? (
          <CameraView
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            facing="back"
            enableTorch={torchOn}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => handleQrValue(data)}
          />
        ) : (
          <View className="flex-1 items-center justify-center px-7 bg-slate-950">
            <View className="w-20 h-20 rounded-3xl bg-[#2563EB]/20 border border-[#60A5FA]/35 items-center justify-center mb-5">
              <QrCode size={36} color="#60A5FA" />
            </View>
            <Text className="text-[20px] font-bold text-white text-center tracking-tight">
              {Platform.OS === 'web'
                ? 'Gunakan Perangkat iOS / Android'
                : permissionDeniedForever
                ? 'Izin Kamera Dinonaktifkan'
                : 'Izinkan Akses Kamera'}
            </Text>
            <Text className="text-[13.5px] text-slate-300 text-center mt-2 leading-5 max-w-[300px]">
              {Platform.OS === 'web'
                ? 'Pemindaian QR gerbang menggunakan kamera aktif di aplikasi HelloSense iOS atau Android.'
                : permissionDeniedForever
                ? 'Aktifkan akses kamera untuk HelloSense melalui menu Pengaturan perangkat Anda.'
                : 'Kamera diperlukan untuk memindai QR Code dinamis di Main Gate sekolah.'}
            </Text>
            {Platform.OS !== 'web' && !hasPermission ? (
              <Button
                label={permissionDeniedForever ? 'Buka Pengaturan' : 'Aktifkan Kamera'}
                className="mt-6 px-7"
                onPress={() => {
                  if (permissionDeniedForever) {
                    Linking.openSettings().catch(() => {});
                  } else {
                    requestPermission();
                  }
                }}
              />
            ) : null}
          </View>
        )}

        {/* Peripheral Scrim & Reticle Window Overlay */}
        {cameraActive ? (
          <View pointerEvents="none" className="absolute inset-0">
            {/* Top scrim */}
            <View className="flex-1 bg-slate-950/65" />

            {/* Middle row with left scrim, clear scan cutout, right scrim */}
            <View className="flex-row items-center" style={{ height: SCAN_FRAME_SIZE }}>
              <View className="flex-1 h-full bg-slate-950/65" />

              <View
                style={{
                  width: SCAN_FRAME_SIZE,
                  height: SCAN_FRAME_SIZE,
                  borderRadius: SCAN_CORNER_RADIUS,
                  overflow: 'hidden',
                }}
                className="relative bg-transparent"
              >
                {/* Hairline subtle edge inside cutout */}
                <View
                  style={{ borderRadius: SCAN_CORNER_RADIUS }}
                  className="absolute inset-0 border border-white/20"
                />

                {/* Animated scan beam / loader */}
                {submitting ? (
                  <View className="flex-1 items-center justify-center bg-slate-950/35">
                    <ActivityIndicator size="large" color="#60A5FA" />
                  </View>
                ) : (
                  <Animated.View
                    style={[
                      {
                        position: 'absolute',
                        left: 18,
                        right: 18,
                        height: 2.5,
                        borderRadius: 999,
                        backgroundColor: '#60A5FA',
                        shadowColor: '#60A5FA',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.9,
                        shadowRadius: 8,
                      },
                      beamStyle,
                    ]}
                  />
                )}

                {/* Four clean corner reticles */}
                <View
                  style={{ borderTopLeftRadius: SCAN_CORNER_RADIUS }}
                  className="absolute top-0 left-0 w-9 h-9 border-t-[3.5px] border-l-[3.5px] border-[#60A5FA]"
                />
                <View
                  style={{ borderTopRightRadius: SCAN_CORNER_RADIUS }}
                  className="absolute top-0 right-0 w-9 h-9 border-t-[3.5px] border-r-[3.5px] border-[#60A5FA]"
                />
                <View
                  style={{ borderBottomLeftRadius: SCAN_CORNER_RADIUS }}
                  className="absolute bottom-0 left-0 w-9 h-9 border-b-[3.5px] border-l-[3.5px] border-[#60A5FA]"
                />
                <View
                  style={{ borderBottomRightRadius: SCAN_CORNER_RADIUS }}
                  className="absolute bottom-0 right-0 w-9 h-9 border-b-[3.5px] border-r-[3.5px] border-[#60A5FA]"
                />
              </View>

              <View className="flex-1 h-full bg-slate-950/65" />
            </View>

            {/* Bottom scrim */}
            <View className="flex-[1.18] bg-slate-950/65 items-center pt-5 px-5">
              <View className="px-4 py-2 rounded-full bg-slate-950/80 border border-white/15">
                <Text className="text-[12.5px] text-white font-medium text-center">
                  {submitting
                    ? 'Memverifikasi QR dengan server...'
                    : 'Arahkan kamera ke QR Code Main Gate HelloSense'}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* Top Navigation Controls (>= 44pt targets & high contrast) */}
        <View
          className="absolute top-0 left-0 right-0 px-5 flex-row items-center justify-between"
          style={{ paddingTop: Math.max(insets.top + 8, 18) }}
        >
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Tutup pemindai QR"
            className="w-11 h-11 rounded-full bg-slate-900/80 border border-white/20 items-center justify-center active:opacity-80"
          >
            <X size={20} color="#FFFFFF" />
          </Pressable>

          <View className="flex-row items-center gap-2 px-4 h-10 rounded-full bg-slate-900/80 border border-white/20">
            <View
              className={`w-2 h-2 rounded-full ${
                policy.status === 'Online' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <Text className="text-[13px] font-semibold text-white">
              Scan QR Masuk
            </Text>
          </View>

          {cameraActive ? (
            <Pressable
              onPress={() => setTorchOn((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={torchOn ? 'Matikan lampu kilat' : 'Nyalakan lampu kilat'}
              className={`w-11 h-11 rounded-full border items-center justify-center active:opacity-80 ${
                torchOn
                  ? 'bg-[#2563EB] border-blue-300'
                  : 'bg-slate-900/80 border-white/20'
              }`}
            >
              <Flashlight size={18} color="#FFFFFF" />
            </Pressable>
          ) : (
            <View className="w-11 h-11" />
          )}
        </View>

        {/* Interactive Error & Bottom Gate Status Bar */}
        <View
          className="absolute bottom-0 left-0 right-0 px-5 gap-3"
          style={{ paddingBottom: Math.max(insets.bottom + 14, 24) }}
        >
          {scanError ? (
            <Pressable
              onPress={unlockScanner}
              accessibilityRole="button"
              accessibilityLabel="Coba pindai ulang"
              className="rounded-2xl bg-red-950/90 border border-red-400/45 px-4 py-3 flex-row items-center justify-between gap-3"
            >
              <View className="flex-row items-center gap-2.5 flex-1">
                <AlertTriangle size={18} color="#FCA5A5" />
                <Text className="text-[12.5px] font-medium text-white flex-1">
                  {scanError}
                </Text>
              </View>
              <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-white/15">
                <RefreshCw size={12} color="#FFFFFF" />
                <Text className="text-[11px] font-semibold text-white">Ulang</Text>
              </View>
            </Pressable>
          ) : null}

          <View className="rounded-3xl bg-slate-900/85 border border-white/15 px-4 py-3.5 gap-2">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-2 flex-1">
                <ShieldCheck size={16} color="#60A5FA" />
                <Text
                  className="text-[13px] font-semibold text-white flex-1"
                  numberOfLines={1}
                >
                  {policy.gateName}
                </Text>
              </View>
              <View className="px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/35">
                <Text className="text-[11px] font-semibold text-blue-200">
                  {policy.qrMode === 'Static Poster' ? 'Static QR' : policy.qrMode}
                </Text>
              </View>
            </View>

            {user.accountStatus === 'Suspended' ? (
              <View className="flex-row items-center gap-2 pt-1 border-t border-white/10">
                <AlertTriangle size={14} color="#FCA5A5" />
                <Text className="text-[12px] font-medium text-red-200 flex-1">
                  Akun berstatus Suspended — hubungi admin sekolah.
                </Text>
              </View>
            ) : todayRecord?.checkInTime ? (
              <View className="flex-row items-center gap-2 pt-1 border-t border-white/10">
                <CheckCircle2 size={14} color="#34D399" />
                <Text
                  className="text-[12px] font-medium text-emerald-200 flex-1"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  Sudah absen masuk hari ini pukul {todayRecord.checkInTime}
                </Text>
              </View>
            ) : (
              <View className="flex-row items-center gap-2 pt-1 border-t border-white/10">
                <Clock size={14} color="#93C5FD" />
                <Text
                  className="text-[12px] text-slate-300 flex-1"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  Batas tepat waktu {policy.onTimeLimit} WIB • Alpha {policy.alphaCutoff} WIB
                </Text>
              </View>
            )}
          </View>
        </View>

        <BottomSheetModal
          visible={Boolean(resultModal?.success && resultModal.record)}
          onClose={handleCloseModal}
        >
          {resultModal?.record ? (
            <View className="items-center">
              <View className="w-16 h-16 rounded-full bg-[#2563EB] items-center justify-center mb-4">
                <Check size={34} color="#FFFFFF" strokeWidth={3} />
              </View>

              <Text className="text-[22px] font-bold text-slate-900 text-center">
                Anda berhasil Absen Masuk
              </Text>
              <Text className="text-[13.5px] text-slate-500 text-center mt-1.5 mb-5">
                {user.name} • {user.department}
              </Text>

              <View className="w-full rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] p-4 mb-5">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-[14px] font-bold text-slate-900">
                    Detail Absen
                  </Text>
                  <StatusBadge status={resultModal.record.status} />
                </View>

                <View className="gap-2.5">
                  <View className="flex-row items-center gap-2.5">
                    <Calendar size={16} color="#2563EB" />
                    <Text className="text-[13.5px] text-slate-700 font-medium">
                      {formatIndonesianDate(resultModal.record.date)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2.5">
                    <Clock size={16} color="#2563EB" />
                    <Text
                      className="text-[13.5px] text-slate-700 font-medium"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {resultModal.record.checkInTime}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2.5">
                    <MapPin size={16} color="#2563EB" />
                    <Text className="text-[13.5px] text-slate-700 font-medium">
                      {resultModal.record.qrLocation || 'Main Gate QR A1'}
                    </Text>
                  </View>
                </View>
              </View>

              <Button
                label="Selesai"
                size="lg"
                className="w-full"
                onPress={handleCloseModal}
              />
            </View>
          ) : null}
        </BottomSheetModal>
      </View>
    </HoverUpPage>
  );
}
