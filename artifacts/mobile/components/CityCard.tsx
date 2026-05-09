import { Ionicons } from "@expo/vector-icons";
import { City } from "@workspace/api-client-react";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// 🟢 Palette verte homogène pour toutes les cartes
const GREEN_SHADES = [
  { bg: "#16a34a", text: "#ffffff", sub: "#bbf7d0", count: "#ffffff" }, // vert foncé
  { bg: "#dcfce7", text: "#15803d", sub: "#86efac", count: "#16a34a" }, // vert clair
  { bg: "#22c55e", text: "#ffffff", sub: "#bbf7d0", count: "#ffffff" }, // vert moyen
];

interface CityCardProps {
  city: City;
  onPress?: () => void;
  index?: number;
}

export function CityCard({ city, onPress, index = 0 }: CityCardProps) {
  const shade = GREEN_SHADES[index % GREEN_SHADES.length];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: shade.bg,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
      onPress={onPress}
    >
      {/* 🗺️ Icône map identique pour toutes les villes */}
      <Ionicons name="map" size={26} color={shade.text} />

      <Text style={[styles.name, { color: shade.text }]} numberOfLines={2}>
        {city.name}
      </Text>

      <View style={styles.countRow}>
        <Text style={[styles.count, { color: shade.count }]}>
          {city.lignesCount}
        </Text>
        <Text style={[styles.countLabel, { color: shade.sub }]}>
          {city.lignesCount > 1 ? "lignes" : "ligne"}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    minHeight: 130,
    justifyContent: "space-between",
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    lineHeight: 20,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  count: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  countLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
