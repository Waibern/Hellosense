import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Calendar,
  Check,
  Clock,
  Flashlight,
  MapPin,
  QrCode,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/ui/Badge';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { Button } from '@/components/ui/Button';
import { buildLiveGateQrPayload, DEMO_QR_PRESETS } from '@/data/seed';
import { useAttendance, type ScanQrResult } from '@/context/AttendanceContext';
import { formatIndonesianDate } from '@/lib/attendance-engine';

export default function ScannerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { scanQrAttendance, todayRecord } = useAttendance();
  const [permission, requestPermission] = useCameraPermissions();

  const [torchOn, setTorchOn] = useState(false);
  const [scanLocked, setScanLocked] = useState(false);
  const [scanError, setScanError] = useState('');
  const [resultModal, setResultModal] = useState<ScanQrResult | null>(null);

  const handleQrValue = (rawData: string) => {
    if (scanLocked) return;
    setScanLocked(true);
    setScanError('');

    const res = scanQrAttendance(rawData);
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
      setTimeout(() => setScanLocked(false), 1200);
    }
  };

  const hasPermission = Boolean(permission?.granted);
  const isCheckOutMode =
    Boolean(todayRecord?.checkInTime) && !todayRecord?.checkOutTime;

  return (
    <View className="flex-1 bg-slate-950">
      {/* Live Camera when permitted and not on web-restricted context */}
      {hasPermission && Platform.OS !== 'web' ? (
        <CameraView
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          facing="back"
          enableTorch={torchOn}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => handleQrValue(data)}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-8 bg-slate-900">
          <View className="w-20 h-20 rounded-3xl bg-blue-500/20 border border-blue-400/40 items-center justify-center mb-4">
            <QrCode size={40} color="#60A5FA" />
          </View>
          <Text className="text-[18px] font-bold text-white text-center">
            {Platform.OS === 'web'
              ? 'Pratinjau Scanner QR HelloSense'
              : 'Izinkan Akses Kamera'}
          </Text>
          <Text className="text-[13.5px] text-slate-300 text-center mt-2 leading-5">
            {Platform.OS === 'web'
              ? 'Pada perangkat iOS/Android kamera aktif otomatis. Gunakan tombol Simulasi Scan QR di bawah untuk menguji alur presensi.'
              : 'Kamera diperlukan untuk memindai QR Code presensi HelloSense di lokasi Anda.'}
          </Text>
          {Platform.OS !== 'web' && !hasPermission ? (
            <Button
              label="Aktifkan Kamera"
              className="mt-5 px-7"
              onPress={() => requestPermission()}
            />
          ) : null}
        </View>
      )}

      {/* Top Overlay Header */}
      <View
        className="absolute top-0 left-0 right-0 px-5 flex-row items-center justify-between"
        style={{ paddingTop: Math.max(insets.top + 10, 20) }}
      >
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-black/45 border border-white/20 items-center justify-center"
        >
          <X size={20} color="#FFFFFF" />
        </Pressable>

        <View className="px-4 py-1.5 rounded-full bg-black/45 border border-white/20">
          <Text className="text-[13px] font-semibold text-white">
            {isCheckOutMode ? 'Scan QR Pulang' : 'Scan QR Masuk'}
          </Text>
        </View>

        <Pressable
          onPress={() => setTorchOn((v) => !v)}
          className={`w-10 h-10 rounded-full border items-center justify-center ${
            torchOn
              ? 'bg-[#2563EB] border-blue-300'
              : 'bg-black/45 border-white/20'
          }`}
        >
          <Flashlight size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Center Viewfinder Frame */}
      <View
        pointerEvents="none"
        className="absolute inset-0 items-center justify-center"
      >
        <View className="w-64 h-64 rounded-3xl border-2 border-white/30 items-center justify-center bg-white/5">
          {/* Blue-white Apple-style corner brackets */}
          <View className="absolute top-0 left-0 w-9 h-9 border-t-4 border-l-4 border-[#60A5FA] rounded-tl-3xl" />
          <View className="absolute top-0 right-0 w-9 h-9 border-t-4 border-r-4 border-[#60A5FA] rounded-tr-3xl" />
          <View className="absolute bottom-0 left-0 w-9 h-9 border-b-4 border-l-4 border-[#60A5FA] rounded-bl-3xl" />
          <View className="absolute bottom-0 right-0 w-9 h-9 border-b-4 border-r-4 border-[#60A5FA] rounded-br-3xl" />
          <View className="w-52 h-0.5 bg-[#60A5FA]/80 rounded-full" />
        </View>
        <Text className="text-[13px] text-white/90 mt-5 font-medium">
          Arahkan kamera ke QR Code HelloSense
        </Text>
        {scanError ? (
          <View className="mt-3 px-4 py-2 rounded-full bg-red-600/90">
            <Text className="text-[12.5px] font-semibold text-white">
              {scanError}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Bottom Simulator Sheet for Emulator / Quick Testing */}
      <View
        className="absolute bottom-0 left-0 right-0 bg-white/95 rounded-t-[28px] px-5 pt-4 border-t border-slate-200"
        style={{ paddingBottom: Math.max(insets.bottom + 14, 24) }}
      >
        <Text className="text-[13px] font-bold text-slate-900">
          Simulasi Scan QR (Mode Uji / Simulator)
        </Text>
        <Text className="text-[12px] text-slate-500 mt-0.5 mb-3">
          Pilih titik QR di bawah untuk mensimulasikan hasil scan kamera.
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {DEMO_QR_PRESETS.map((preset) => (
            <Pressable
              key={preset.id}
              onPress={() =>
                handleQrValue(
                  preset.dynamicLive ? buildLiveGateQrPayload() : preset.payload
                )
              }
              className="flex-row items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] active:opacity-80"
            >
              <QrCode size={15} color="#2563EB" />
              <Text className="text-[12.5px] font-semibold text-[#1D4ED8]">
                {preset.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Success Sheet Modal (mirrors top-right screen of reference) */}
      <BottomSheetModal
        visible={Boolean(resultModal?.success && resultModal.record)}
        onClose={() => {
          setResultModal(null);
          setScanLocked(false);
          router.back();
        }}
      >
        {resultModal?.record ? (
          <View className="items-center">
            <View className="w-16 h-16 rounded-full bg-[#2563EB] items-center justify-center mb-4">
              <Check size={34} color="#FFFFFF" strokeWidth={3} />
            </View>

            <Text className="text-[22px] font-bold text-slate-900 text-center">
              {resultModal.action === 'check_out'
                ? 'Anda berhasil Absen Pulang'
                : 'Anda berhasil Absen'}
            </Text>
            <Text className="text-[13.5px] text-slate-500 text-center mt-1.5 mb-5">
              Selamat data absen Anda berhasil di rekam
            </Text>

            {/* Detail Absen Card */}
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
                    {resultModal.action === 'check_out'
                      ? resultModal.record.checkOutTime
                      : resultModal.record.checkInTime}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2.5">
                  <MapPin size={16} color="#2563EB" />
                  <Text className="text-[13.5px] text-slate-700 font-medium">
                    {resultModal.record.qrLocation || 'Titik QR HelloSense'}
                  </Text>
                </View>
              </View>
            </View>

            <Button
              label="Tutup"
              size="lg"
              className="w-full"
              onPress={() => {
                setResultModal(null);
                setScanLocked(false);
                router.back();
              }}
            />
          </View>
        ) : null}
      </BottomSheetModal>
    </View>
  );
}
