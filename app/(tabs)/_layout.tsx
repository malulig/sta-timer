import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function Layout() {
  return (
    <Tabs
      screenOptions={{
        headerTitleAlign: "center",
        headerStyle: {
          backgroundColor: "#fff",
        },
        headerTitleStyle: {
          fontWeight: "700",
          fontSize: 18,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Apnea Trainer",
          headerTitle: "Breathing Trainer",
          tabBarLabel: "Home",
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="logs" options={{ title: "Logs" }} />
      <Tabs.Screen
        name="groupSTA"
        options={{
          title: "Group STA",
          headerTitle: "Group STA Trainer",
          tabBarLabel: "Group STA",
          tabBarIcon: ({ color, size }) => <FontAwesome6 name="users" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
