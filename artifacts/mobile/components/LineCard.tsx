import { Ionicons } from "@expo/vector-icons";
import { Ligne } from "@workspace/api-client-react";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface LineCardProps {
  ligne: Ligne;
  onPress?: () => void;
  compact?: boolean;
}

function getNumeroDisplay(numero: string): string {
  if (numero.length > 3 || !/^[\dA-Z]{1,3}$/i.test(numero)) {
    return "★";
  }
  return numero;
}

export function LineCard({ ligne, onPress, compact = false }: LineCardProps) {
  const colors = useColors();
  const display = getNumeroDisplay(ligne.numero);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
      onPress={onPress}
    >
      <View style={[styles.badge, { backgroundColor: colors.primary }]}>
        <Text style={[styles.badgeText, { color: colors.primaryForeground }]} numberOfLines={1}>
          {display}
        </Text>
      </View>

      <View style={styles.content}>
        <Text
          style={[styles.nom, { color: colors.foreground }]}
          numberOfLines={compact ? 1 : 2}
        >
          {ligne.nom}
        </Text>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Ionicons name="map-outline" size={12} color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {ligne.cityName}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="navigate-outline" size={12} color={colors.primary} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {ligne.arretsCount} arrêts
            </Text>
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  badgeText: {
    fontSize: Platform.OS === "web" ? 13 : 12,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  content: {
    flex: 1,
    gap: 4,
  },
  nom: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 20,
  },
  meta: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metaText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
