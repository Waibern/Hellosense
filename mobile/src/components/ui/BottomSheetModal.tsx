import React from 'react';
import {
  Modal,
  Pressable,
  View,
  type ModalProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';

interface BottomSheetModalProps extends Omit<ModalProps, 'children'> {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  contentClassName?: string;
}

export function BottomSheetModal({
  visible,
  onClose,
  children,
  contentClassName,
  ...props
}: BottomSheetModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      {...props}
    >
      <View className="flex-1 justify-end bg-slate-950/45">
        <Pressable className="flex-1" onPress={onClose} />
        <View
          className={cn(
            'bg-white rounded-t-[32px] px-6 pt-3 border-t border-slate-100',
            contentClassName
          )}
          style={{
            paddingBottom: Math.max(insets.bottom + 16, 28),
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: -8 },
            shadowOpacity: 0.12,
            shadowRadius: 24,
            elevation: 16,
          }}
        >
          <View className="w-10 h-1.5 rounded-full bg-slate-200 self-center mb-5" />
          {children}
        </View>
      </View>
    </Modal>
  );
}
