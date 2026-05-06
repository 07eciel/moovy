import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

const HORAIRES = [
  "05:00", "06:00", "07:00", "08:00", "09:00", "10:00",
  "11:00", "12:00", "13:00", "14:00", "15:00", "16:00",
  "17:00", "18:00", "19:00", "20:00", "21:00", "22:00",
];

function getNextBus(): { time: string; minsLeft: number } | null {
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  for (const h of HORAIRES) {
    const [hours, mins] = h.split(":").map(Number);
    const totalMins = hours * 60 + (mins ?? 0);
    if (totalMins > currentMins) {
      return { time: h, minsLeft: totalMins - currentMins };
    }
  }
  return null;
}

export function NextBusBadge() {
  const colors = useColors();
  const [next, setNext] = useState(getNextBus());

  useEffect(() => {
    const timer = setInterval(() => {
      setNext(getNextBus());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  if (!next) {
    return (
      <View style={[styles.container, { backgroundColor: colors.muted }]}>
        <Ionicons name="bus" size={18} color={colors.mutedForeground} />
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          Service terminé
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <Ionicons name="bus" size={18} color={colors.primaryForeground} />
      <View>
        <Text style={[styles.label, { color: colors.primaryForeground }]}>
          Prochain bus
        </Text>
        <Text style={[styles.time, { color: colors.primaryForeground }]}>
          {next.time} · dans {next.minsLeft} min
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    opacity: 0.8,
  },
  time: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
});
