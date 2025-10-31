import AntDesign from "@expo/vector-icons/AntDesign";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TimerPickerModal, type TimerPickerModalRef } from "react-native-timer-picker";
type Props = {
  valueSeconds: number;
  onChange: (nextSeconds: number) => void;
  min?: number; // секунды
  max?: number; // секунды
  step?: number; // секунды
  label?: string;
};

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
function roundToStep(v: number, step: number) {
  if (step <= 1) return v;
  return Math.round(v / step) * step;
}
function toHMS(total: number) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.max(0, total % 60);
  return { h, m, s };
}
function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export default function TimeWheel({ valueSeconds, onChange, min = 0, max = 59 * 60 + 59, step = 1 }: Props) {
  const [visible, setVisible] = useState(false);
  const modalRef = useRef<TimerPickerModalRef>(null);

  const text = useMemo(() => {
    const { h, m, s } = toHMS(valueSeconds);
    return h > 0 ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
  }, [valueSeconds]);

  useEffect(() => {
    if (!visible) return;
    const { h, m, s } = toHMS(valueSeconds);
    const id = setTimeout(() => {
      modalRef.current?.setValue?.({ hours: h, minutes: m, seconds: s }, { animated: false });
    }, 0);
    return () => clearTimeout(id);
  }, [visible, valueSeconds]);

  const handleConfirm = (picked: { hours?: number; minutes?: number; seconds?: number }) => {
    const h = picked.hours ?? 0;
    const m = picked.minutes ?? 0;
    const s = picked.seconds ?? 0;
    let total = h * 3600 + m * 60 + s;
    total = clamp(roundToStep(total, step), min, max);
    onChange(total);
    setVisible(false);
  };

  return (
    <View style={styles.root}>
      {/* Кнопка открытия модалки */}
      <Pressable onPress={() => setVisible(true)} style={styles.valueBtn} android_ripple={{ color: "#e5e7eb" }}>
        <AntDesign
          name="edit"
          size={12}
          color="#707070"
          style={{ justifyContent: "flex-end", alignSelf: "flex-end" }}
        />
        <Text style={styles.valueText}>{text}</Text>
      </Pressable>

      <TimerPickerModal
        ref={modalRef}
        visible={visible}
        setIsVisible={setVisible}
        onConfirm={handleConfirm}
        onCancel={() => setVisible(false)}
        closeOnOverlayPress
        modalTitle="Выбор времени"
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
        hideHours={max < 3600}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  labelRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  valueBtn: {
    alignSelf: "flex-start",
    borderRadius: 10,
    backgroundColor: "#e0e7ff",
    paddingVertical: 5,
    paddingHorizontal: 5,
    paddingLeft: 26,
    paddingBottom: 20,
    width: 120,
  },
  valueText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1044b3",
  },
  hint: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
    textAlign: "right",
  },
});
