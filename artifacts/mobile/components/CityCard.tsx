import { Ionicons } from "@expo/vector-icons";
import { City } from "@workspace/api-client-react";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

const CITY_ICONS: Record<string, string> = {
  "Ouagadougou": "business",
  "Bobo Dioulasso": "partly-sunny",
  "Koudougou": "leaf",
  "Ouahigouya": "water",
  "Dédougou": "star",
};

interface CityCardProps {
  city: City;
  onPress?: () => void;
  index?: number;
}

export function CityCard({ city, onPress, index = 0 }: CityCardProps) {
  const colors = useColors();
  const iconName = (CITY_ICONS[city.name] ?? "map") as keyof typeof Ionicons.glyphMap;

  const isAccent = index % 3 === 0;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isAccent ? colors.accent : colors.card,
          borderColor: isAccent ? colors.accent : colors.border,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
      onPress={onPress}
    >
      <Ionicons
        name={iconName}
        size={28}
        color={isAccent ? colors.accentForeground : colors.primary}
      />
      <Text
        style={[
          styles.name,
          { color: isAccent ? colors.accentForeground : colors.foreground },
        ]}
        numberOfLines={2}
      >
        {city.name}
      </Text>
      <View style={styles.countRow}>
        <Text
          style={[
            styles.count,
            { color: isAccent ? colors.accentForeground : colors.primary },
          ]}
        >
          {city.lignesCount}
        </Text>
        <Text
          style={[
            styles.countLabel,
            { color: isAccent ? colors.accentForeground : colors.mutedForeground },
          ]}
        >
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
    borderWidth: 1.5,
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
