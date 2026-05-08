import { Ionicons } from "@expo/vector-icons";
import { useGetCities, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState, useCallback } from "react";
import {
  Dimensions,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineCard } from "@/components/LineCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = Math.min((SCREEN_W - 52) / 2, 200);

const CITY_PALETTE = [
  { bg: "#16A34A", text: "#fff", icon: "🌿" },
  { bg: "#FACC15", text: "#1c1917", icon: "☀️" },
  { bg: "#6366f1", text: "#fff", icon: "🏙️" },
  { bg: "#f97316", text: "#fff", icon: "🌆" },
  { bg: "#ec4899", text: "#fff", icon: "🌸" },
];

function getGreeting(name?: string) {
  const h = new Date().getHours();
  const base = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  return name ? `${base}, ${name.split(" ")[0]}` : base;
}

function getNextDeparture() {
  const hours = [5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22];
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const next = hours.find(h => h * 60 > nowMins);
  if (!next) return null;
  return { label: `${String(next).padStart(2,"0")}:00`, minsLeft: next * 60 - nowMins };
}

function NextBusCard() {
  const colors = useColors();
  const dep = getNextDeparture();

  if (!dep) {
    return (
      <View style={[styles.nextBusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="moon-outline" size={22} color={colors.mutedForeground} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.nextBusLabel, { color: colors.mutedForeground }]}>Service terminé</Text>
          <Text style={[styles.nextBusTime, { color: colors.foreground }]}>Reprise à 05:00</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.nextBusCard, { backgroundColor: colors.primary }]}>
      <View style={styles.nextBusLeft}>
        <View style={styles.nextBusBadge}>
          <Ionicons name="bus" size={12} color={colors.primary} />
          <Text style={[styles.nextBusBadgeText, { color: colors.primary }]}>Prochain départ</Text>
        </View>
        <Text style={styles.nextBusTimeWhite}>{dep.label}</Text>
        <Text style={styles.nextBusSub}>dans {dep.minsLeft} min</Text>
      </View>
      <View style={styles.nextBusCountdown}>
        <Text style={styles.nextBusCountdownNum}>{dep.minsLeft}</Text>
        <Text style={styles.nextBusCountdownUnit}>min</Text>
      </View>
    </View>
  );
}

function CityBentoCard({
  city,
  index,
  onPress,
}: {
  city: { id: number; name: string; lignesCount: number };
  index: number;
  onPress: () => void;
}) {
  const palette = CITY_PALETTE[index % CITY_PALETTE.length];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.cityCard,
        { backgroundColor: palette.bg, width: CARD_W, opacity: pressed ? 0.88 : 1 },
      ]}
    >
      <Text style={styles.cityEmoji}>{palette.icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.cityName, { color: palette.text }]} numberOfLines={2}>
          {city.name}
        </Text>
        <Text style={[styles.cityCount, { color: palette.text + "CC" }]}>
          {city.lignesCount} ligne{city.lignesCount !== 1 ? "s" : ""}
        </Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: cities, refetch: refetchCities } = useGetCities();
  const { data: lignes, refetch: refetchLignes } = useGetLignes({ q: "" });

  const activeCities = (cities ?? []).filter(c => c.lignesCount > 0);
  const featuredLines = lignes?.slice(0, 4) ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchCities(), refetchLignes()]);
    setRefreshing(false);
  }, [refetchCities, refetchLignes]);

  const topInset = Platform.OS === "web" ? 20 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topInset + 20, paddingBottom: bottomInset + 100 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {getGreeting(user?.name)}
          </Text>
          <Text style={[styles.brand, { color: colors.foreground }]}>MOOVY</Text>
        </View>
        <Pressable
          onPress={() => router.push("/profil")}
          style={[styles.avatarBtn, { backgroundColor: colors.primary }]}
        >
          {user ? (
            <Text style={[styles.avatarInitial, { color: colors.primaryForeground }]}>
              {user.name.charAt(0).toUpperCase()}
            </Text>
          ) : (
            <Ionicons name="person-outline" size={20} color={colors.primaryForeground} />
          )}
        </Pressable>
      </View>

      {/* ── Recherche ── */}
      <Pressable
        onPress={() => router.push("/(tabs)/search")}
        style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <Ionicons name="search" size={18} color={colors.mutedForeground} />
        <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
          Rechercher une ligne ou un arrêt…
        </Text>
      </Pressable>

      {/* ── Prochain bus ── */}
      <NextBusCard />

      {/* ── Stats ── */}
      <View style={styles.statsRow}>
        {[
          { label: "Lignes", value: lignes?.length ?? "—", icon: "git-branch-outline" as const },
          { label: "Villes", value: activeCities.length || "—", icon: "location-outline" as const },
          { label: "Départs/j", value: 18, icon: "time-outline" as const },
        ].map(stat => (
          <View key={stat.label} style={[styles.statChip, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name={stat.icon} size={14} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.foreground }]}>{stat.value}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* ── Villes ── */}
      {activeCities.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Villes desservies</Text>
            <Pressable onPress={() => router.push("/(tabs)/lignes")} style={styles.seeAll}>
              <Text style={[styles.seeAllText, { color: colors.primary }]}>Voir tout</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.cityGrid}>
            {activeCities.map((city, i) => (
              <CityBentoCard
                key={city.id}
                city={city}
                index={i}
                onPress={() =>
                  router.push({ pathname: "/city/[id]", params: { id: city.id, name: city.name } })
                }
              />
            ))}
          </View>
        </View>
      )}

      {/* ── Lignes à explorer ── */}
      {featuredLines.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Lignes à explorer</Text>
            <Pressable onPress={() => router.push("/(tabs)/lignes")} style={styles.seeAll}>
              <Text style={[styles.seeAllText, { color: colors.primary }]}>Toutes</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.linesList}>
            {featuredLines.map(ligne => (
              <LineCard
                key={ligne.id}
                ligne={ligne}
                compact
                onPress={() =>
                  router.push({ pathname: "/line/[id]", params: { id: ligne.id } })
                }
              />
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 2 },
  brand: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: -1 },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  avatarInitial: { fontSize: 18, fontFamily: "Inter_700Bold" },

  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  searchPlaceholder: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },

  nextBusCard: {
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  nextBusLeft: { flex: 1, gap: 4 },
  nextBusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  nextBusBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  nextBusTimeWhite: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -1,
    marginTop: 4,
  },
  nextBusSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  nextBusLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  nextBusTime: { fontSize: 20, fontFamily: "Inter_700Bold", marginTop: 2 },
  nextBusCountdown: { alignItems: "center" },
  nextBusCountdownNum: {
    fontSize: 52,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -2,
    lineHeight: 54,
  },
  nextBusCountdownUnit: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.75)",
  },

  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statChip: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },

  section: { gap: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAllText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  cityGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  cityCard: {
    borderRadius: 20,
    padding: 16,
    gap: 8,
    minHeight: 110,
    justifyContent: "space-between",
  },
  cityEmoji: { fontSize: 28 },
  cityName: { fontSize: 16, fontFamily: "Inter_700Bold", lineHeight: 20 },
  cityCount: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2 },

  linesList: { gap: 10 },
});
