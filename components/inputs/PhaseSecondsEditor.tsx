import AntDesign from "@expo/vector-icons/AntDesign";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TimerPickerModal, type TimerPickerModalRef } from "react-native-timer-picker";

type Props = {
  label: string;
  color: string;
  value: number; // секунды
  onChange: (next: number) => void;
  min?: number; // сек
  max?: number; // сек
  step?: number; // сек
};

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
function roundToStep(v: number, step: number) {
  if (step <= 1) return v;
  return Math.round(v / step) * step;
}
function toMS(total: number) {
  const m = Math.floor(total / 60);
  const s = Math.max(0, total % 60);
  return { m, s };
}
function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export default function PhaseSecondsEditor({ label, color, value, onChange, min = 1, max = 600, step = 1 }: Props) {
  const [visible, setVisible] = useState(false);
  const modalRef = useRef<TimerPickerModalRef>(null);

  // ПОКАЗЫВАЕМ MM:SS
  const displayText = useMemo(() => {
    const { m, s } = toMS(value);
    return `${pad2(m)}:${pad2(s)}`;
  }, [value]);

  // При открытии модалки — проставляем текущее значение минут/секунд
  useEffect(() => {
    if (!visible) return;
    const { m, s } = toMS(value);
    const id = setTimeout(() => {
      modalRef.current?.setValue?.({ minutes: m, seconds: s }, { animated: false });
    }, 0);
    return () => clearTimeout(id);
  }, [visible, value]);

  const handleConfirm = (picked: { hours?: number; minutes?: number; seconds?: number }) => {
    const m = picked.minutes ?? 0;
    const s = picked.seconds ?? 0;
    let total = m * 60 + s;
    total = clamp(roundToStep(total, step), min, max);
    onChange(total);
    setVisible(false);
  };

  return (
    <View style={styles.column}>
      {/* Ряд: цветная точка + лейбл (стили сохранены) */}
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={styles.label}>{label}</Text>
      </View>

      {/* Значение MM:SS — нажимаем и открываем пикер */}
      <Pressable onPress={() => setVisible(true)} hitSlop={10} style={styles.valueBtn}>
        <AntDesign
          name="edit"
          size={12}
          color="#707070"
          style={{ justifyContent: "flex-end", alignSelf: "flex-end" }}
        />
        <Text style={styles.value}>{displayText}</Text>
      </Pressable>

      <TimerPickerModal
        ref={modalRef}
        visible={visible}
        setIsVisible={setVisible}
        onConfirm={handleConfirm}
        onCancel={() => setVisible(false)}
        closeOnOverlayPress
        modalTitle="Время фазы"
        LinearGradient={LinearGradient}
        confirmButtonText="Выбрать"
        cancelButtonText="Отмена"
        styles={{
          theme: "light",
          confirmButton: {
            backgroundColor: "#0ea5e9",
            color: "#ffffff",
            borderRadius: 12,
            borderColor: "#0ea5e9",
            fontWeight: "800",
          },
          cancelButton: {
            backgroundColor: "#f7c673ff",
            color: "#ffffff",
            borderColor: "#f7c673ff",
            fontWeight: "800",
          },
          modalTitle: { fontWeight: "600", color: "#111827" },
          text: { color: "#1044b3" },
        }}
        hideHours
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 5, width: "100%" },
  column: { flexDirection: "column", alignItems: "center", gap: 5, width: "50%" },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { width: 140, fontSize: 16 },
  step: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { fontSize: 20, fontWeight: "700", color: "#212d48ff" },
  value: {
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: "#1044b3ff",
    backgroundColor: "#e0e7ff",
    borderRadius: 8,
  },
  valueActive: { backgroundColor: "#dbeafe" },
  valueBtn: {
    alignSelf: "flex-start",
    borderRadius: 10,
    backgroundColor: "#e0e7ff",
    paddingVertical: 5,
    paddingHorizontal: 5,
    paddingBottom: 16,
    width: 120,
  },
});
