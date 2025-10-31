import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

/* импорт крутилок */
import PhaseSecondsEditor from "../components/inputs/PhaseSecondsEditor";
import TimeWheel from "../components/inputs/TimeWheel";

/* фазы и метаданные */
type PhaseKey = "inhale" | "hold1" | "exhale" | "hold2";
type PhaseDurations = Record<PhaseKey, number>;
const PHASE_META: Record<PhaseKey, { label: string; color: string }> = {
  inhale: { label: "Вдох", color: "#22c55e" },
  hold1: { label: "Задержка", color: "#eab308" },
  exhale: { label: "Выдох", color: "#38bdf8" },
  hold2: { label: "Задержка", color: "#fca5a5" },
};
const ORDER: PhaseKey[] = ["inhale", "hold1", "exhale", "hold2"];
const DEFAULT_DURATIONS: PhaseDurations = { inhale: 4, hold1: 4, exhale: 4, hold2: 4 };

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function secondsToMMSS(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.max(0, Math.floor(sec % 60));
  return { m, s };
}

export default function Square() {
  const router = useRouter();

  const screenW = Dimensions.get("window").width;
  const size = Math.min(300, Math.max(240, screenW - 64)); // адаптивный диаметр круга
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const [durations, setDurations] = useState<PhaseDurations>(DEFAULT_DURATIONS);
  const [sessionTotal, setSessionTotal] = useState<number>(300);

  const [phaseIndex, setPhaseIndex] = useState<number>(0);
  const phaseKey = ORDER[phaseIndex] ?? "inhale";
  const meta = PHASE_META[phaseKey] ?? PHASE_META.inhale;

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  /* ЕДИНЫЕ ЧАСЫ */
  const sessionEndsAt = useRef<number | null>(null);
  const phaseEndsAt = useRef<number | null>(null);

  /* Остатки (сек) */
  const [sessionLeft, setSessionLeft] = useState<number>(sessionTotal);
  const [remainingPhase, setRemainingPhase] = useState<number>(durations[phaseKey]);

  /* для паузы */
  const pausedSessionLeft = useRef<number>(0);
  const pausedPhaseLeft = useRef<number>(0);

  /* для reanimated круга */
  const progress = useSharedValue(0);
  const advancingRef = useRef(false);

  const nowMs = () => Date.now();

  const getSessionLeftSec = useCallback(() => {
    if (!sessionEndsAt.current) return 0;
    return Math.max(0, (sessionEndsAt.current - nowMs()) / 1000);
  }, []);

  const getPhaseLeftSec = useCallback(() => {
    if (!phaseEndsAt.current) return 0;
    return Math.max(0, (phaseEndsAt.current - nowMs()) / 1000);
  }, []);

  const startPhase = useCallback(
    (durationSec: number) => {
      phaseEndsAt.current = nowMs() + Math.max(0, durationSec) * 1000;

      cancelAnimation(progress);
      progress.value = 0;
      advancingRef.current = false;

      const durMs = Math.max(1, Math.round(durationSec * 1000));
      progress.value = withTiming(1, { duration: durMs, easing: Easing.linear }, (finished) => {
        if (finished) runOnJS(onPhaseMaybeComplete)("timing");
      });
    },
    [progress]
  );

  const onPhaseMaybeComplete = useCallback(
    (source: "timing" | "poll") => {
      if (advancingRef.current) return;
      if (!isRunning) return;

      const sessLeft = getSessionLeftSec();
      if (sessLeft <= 0.0001) {
        // сессия закончилась
        advancingRef.current = true;
        setIsRunning(false);
        setIsPaused(false);
        cancelAnimation(progress);
        progress.value = 0;
        sessionEndsAt.current = null;
        phaseEndsAt.current = null;
        setSessionLeft(0);
        setRemainingPhase(0);
        return;
      }

      // следующая фаза
      advancingRef.current = true;
      setPhaseIndex((idx) => (idx + 1) % ORDER.length);
    },
    [getSessionLeftSec, isRunning, progress]
  );

  useEffect(() => {
    if (!isRunning || isPaused) return;
    const id = setInterval(() => {
      const sessLeft = getSessionLeftSec();
      const phLeft = getPhaseLeftSec();

      setSessionLeft(sessLeft);
      setRemainingPhase(Math.ceil(phLeft));

      if (phLeft <= 0.001) onPhaseMaybeComplete("poll");
    }, 100);

    return () => clearInterval(id);
  }, [isRunning, isPaused, getSessionLeftSec, getPhaseLeftSec, onPhaseMaybeComplete]);

  /* При смене фазы */
  useEffect(() => {
    const sessLeft = getSessionLeftSec();
    const phaseDur = durations[phaseKey];
    const nextDur = Math.min(phaseDur, sessLeft);

    setRemainingPhase(Math.ceil(nextDur));

    if (isRunning && !isPaused && sessLeft > 0) {
      startPhase(nextDur);
    } else {
      cancelAnimation(progress);
      progress.value = 0;
      phaseEndsAt.current = null;
      advancingRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseKey]);

  const handleStart = useCallback(() => {
    sessionEndsAt.current = nowMs() + sessionTotal * 1000;

    setPhaseIndex(0);
    setIsPaused(false);
    setIsRunning(true);

    const firstDur = Math.min(durations[ORDER[0]], sessionTotal);
    setSessionLeft(sessionTotal);
    startPhase(firstDur);
  }, [durations, sessionTotal, startPhase]);

  const handlePause = useCallback(() => {
    if (!isRunning || isPaused) return;
    setIsPaused(true);
    pausedSessionLeft.current = getSessionLeftSec();
    pausedPhaseLeft.current = getPhaseLeftSec();

    cancelAnimation(progress);
    progress.value = progress.value;
  }, [isRunning, isPaused, getSessionLeftSec, getPhaseLeftSec, progress]);

  const handleResume = useCallback(() => {
    if (!isRunning || !isPaused || (pausedSessionLeft.current ?? 0) <= 0) return;

    setIsPaused(false);

    const sessLeft = Math.max(0, pausedSessionLeft.current);
    const phLeft = Math.max(0, pausedPhaseLeft.current);

    sessionEndsAt.current = nowMs() + sessLeft * 1000;

    const actualPhaseDur = Math.min(phLeft, sessLeft);
    startPhase(actualPhaseDur);
  }, [isRunning, isPaused, startPhase]);

  const handleStop = useCallback(() => {
    setIsRunning(false);
    setIsPaused(false);
    cancelAnimation(progress);
    progress.value = 0;
    advancingRef.current = false;

    sessionEndsAt.current = null;
    phaseEndsAt.current = null;

    setSessionLeft(sessionTotal);
    setRemainingPhase(durations.inhale);
    setPhaseIndex(0);
  }, [durations.inhale, progress, sessionTotal]);

  const animatedProps = useAnimatedProps(() => {
    const dashoffset = circumference * (1 - progress.value);
    return { strokeDashoffset: dashoffset } as any;
  }, [circumference]);

  const onChangeSession = useCallback(
    (nextSeconds: number) => {
      setSessionTotal(nextSeconds);
      setSessionLeft(nextSeconds);
      if (isRunning) handleStop();
    },
    [isRunning, handleStop]
  );

  const onChangePhase = useCallback(
    (key: PhaseKey, nextSeconds: number) => {
      setDurations((prev) => ({ ...prev, [key]: nextSeconds }));
      if (key === phaseKey) setRemainingPhase(Math.min(nextSeconds, Math.ceil(getSessionLeftSec())));
      if (isRunning) {
        if (key === phaseKey && !isPaused) {
          const sessLeft = getSessionLeftSec();
          const nextDur = Math.min(nextSeconds, sessLeft);
          startPhase(nextDur);
        }
      }
    },
    [phaseKey, isRunning, isPaused, getSessionLeftSec, startPhase]
  );

  const totalPhaseSeconds = durations.inhale + durations.hold1 + durations.exhale + durations.hold2;
  const phaseNumber = ORDER.indexOf(phaseKey) + 1 || 1;
  const sessionMMSS = secondsToMMSS(Math.round(sessionLeft));

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      {/* CONTENT */}
      <View style={styles.container}>
        {/* CIRCLE */}
        <View style={styles.circleCard}>
          <View style={styles.circleWrapper}>
            <Svg width={size} height={size}>
              <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#e5e7eb" strokeWidth={strokeWidth} fill="none" />
              <AnimatedCircle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={meta.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${circumference} ${circumference}`}
                animatedProps={animatedProps}
                strokeLinecap="round"
                rotation={-90}
                originX={size / 2}
                originY={size / 2}
              />
            </Svg>

            <View style={styles.centerLabelWrapper}>
              <Text style={[styles.phaseName, { color: meta.color }]}>{meta.label}</Text>
              <Text style={styles.timeLeft}>
                {String(Math.floor(remainingPhase / 60)).padStart(2, "0")}:
                {String(Math.floor(remainingPhase % 60)).padStart(2, "0")}
              </Text>
              <Text style={styles.subtle}>
                {phaseNumber}/4 • фазы {Math.floor(totalPhaseSeconds / 60)}м {totalPhaseSeconds % 60}с
              </Text>
              <Text style={styles.subtle}>
                сессия {String(sessionMMSS.m).padStart(2, "0")}:{String(sessionMMSS.s).padStart(2, "0")}
              </Text>
            </View>
          </View>
        </View>

        {/* 2×2 GRID OF PHASES */}
        <View style={styles.grid}>
          <View style={styles.cell}>
            <PhaseSecondsEditor
              label="Вдох"
              color={PHASE_META.inhale.color}
              value={durations.inhale}
              onChange={(v) => onChangePhase("inhale", v)}
            />
          </View>
          <View style={styles.cell}>
            <PhaseSecondsEditor
              label="Задержка"
              color={PHASE_META.hold1.color}
              value={durations.hold1}
              onChange={(v) => onChangePhase("hold1", v)}
            />
          </View>
          <View style={styles.cell}>
            <PhaseSecondsEditor
              label="Задержка (выдох)"
              color={PHASE_META.hold2.color}
              value={durations.hold2}
              onChange={(v) => onChangePhase("hold2", v)}
            />
          </View>
          <View style={styles.cell}>
            <PhaseSecondsEditor
              label="Выдох"
              color={PHASE_META.exhale.color}
              value={durations.exhale}
              onChange={(v) => onChangePhase("exhale", v)}
            />
          </View>
        </View>

        {/* SESSION BLOCK FULL WIDTH */}
        <View style={styles.fullCard}>
          <View style={styles.blockTitleContainer}>
            <View style={styles.dot} />
            <Text style={styles.blockTitle}>Сессия всего</Text>
          </View>
          <TimeWheel valueSeconds={sessionTotal} onChange={onChangeSession} label="" />
        </View>
      </View>

      {/* BOTTOM CONTROLS — без «Сброс» */}
      <View style={styles.controlsBar}>
        {!isRunning ? (
          <Pressable style={[styles.btn, styles.btnPrimary]} onPress={handleStart}>
            <Text style={styles.btnText}>Старт</Text>
          </Pressable>
        ) : !isPaused ? (
          <>
            <Pressable style={[styles.btn, styles.btnWarn]} onPress={handlePause}>
              <Text style={styles.btnText}>Пауза</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnDanger]} onPress={handleStop}>
              <Text style={styles.btnText}>Стоп</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable style={[styles.btn, styles.btnPrimary]} onPress={handleResume}>
              <Text style={styles.btnText}>Продолжить</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnDanger]} onPress={handleStop}>
              <Text style={styles.btnText}>Стоп</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /* header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.select({ ios: 6, android: 8, default: 8 }),
    paddingBottom: 8,
    backgroundColor: "#ffffff",
  },
  backBtn: { padding: 8, borderRadius: 10, backgroundColor: "#f3f4f6" },
  headerTitle: { marginLeft: 12, fontSize: 18, fontWeight: "700" },

  /* page */
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 96, // место под нижнюю панель
    gap: 12,
    backgroundColor: "#ffffff",
  },

  /* circle card */
  circleCard: {
    borderRadius: 16,
    backgroundColor: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 8,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  circleWrapper: { width: "100%", alignItems: "center", justifyContent: "center", marginTop: 4 },
  centerLabelWrapper: { position: "absolute", alignItems: "center" },
  phaseName: { fontSize: 28, fontWeight: "800" },
  timeLeft: { fontSize: 30, fontWeight: "900", letterSpacing: 1, marginTop: 4 },
  subtle: { fontSize: 12, color: "#6b7280", marginTop: 2, textAlign: "center" },

  legend: { flexDirection: "row", gap: 14, flexWrap: "wrap", justifyContent: "center", marginTop: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendText: { fontSize: 13, color: "#111827" },
  colorDotLg: { width: 12, height: 12, borderRadius: 6 },

  /* 2×2 grid */
  grid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  blockTitleContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 6,
  },
  cell: {
    width: "48%",
    flexGrow: 1,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    padding: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    marginBottom: 8,
    paddingLeft: 40,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#111827",
  },

  /* full width card */
  fullCard: {
    width: "100%",
    borderRadius: 16,
    backgroundColor: "#ffffff",
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  blockTitle: { fontSize: 14, fontWeight: "700", marginBottom: 8, color: "#111827" },

  /* bottom controls (fixed) */
  controlsBar: {
    height: 100,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    padding: 20,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  btn: {
    borderRadius: 12,
    width: 120,
    height: 48,
    gap: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  btnText: { fontWeight: "800", color: "white" },
  btnPrimary: { backgroundColor: "#0ea5e9" },
  btnWarn: { backgroundColor: "#f7c673ff" },
  btnDanger: { backgroundColor: "#ef4444" },
});
