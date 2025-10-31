import Feather from "@expo/vector-icons/Feather";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function Home() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🌊</Text>
      <Text style={styles.subtitle}>Выберите тип тренировки</Text>

      <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => router.push("/triangle")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialCommunityIcons name="triangle-outline" size={24} color="white" />
          <Text style={styles.btnText}>Triangle</Text>
        </View>
      </Pressable>
      <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => router.push("/square")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Feather name="square" size={24} color="white" />
          <Text style={styles.btnText}>Square</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#fff" },
  logo: { fontSize: 40, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#6b7280", marginBottom: 24 },
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    minWidth: 220,
    alignItems: "center",
    margin: 8,
  },
  btnPrimary: { backgroundColor: "#2563eb" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
