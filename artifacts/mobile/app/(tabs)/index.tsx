import { Ionicons } from "@expo/vector-icons";
import { useGetCities, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState, useCallback } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CityCard } from "@/components/CityCard";
import { LineCard } from "@/components/LineCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

// ─── Helpers ─────────────────────────────────────────────

function getNextDeparture() {
  const hours = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const next = hours.find((h) => h * 60 > nowMins);
  if (!next) return null;
  return {
    hour: next,
    minsLeft: next * 60 - nowMins,
    label: `${String(next).padStart(2, "0")}:00`,
  };
}

function getGreeting(name?: string) {
  const hour = new Date().getHours();
  let greeting = "Bonjour";
  if (hour >= 18) greeting = "Bonsoir";
  else if (hour >= 12) greeting = "Bon après-midi";
  return name ? `${greeting}, ${name.split(" ")[0]}` : greeting;
}

// ─── Composants ──────────────────────────────────────────

function SearchBar({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.searchBar,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <Ionicons name="search" size={18} color={colors.mutedForeground} />
      <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
        Où allez-vous ?
      </Text>
      <View style={[styles.searchShortcut, { backgroundColor: colors.muted }]}>
        {/* 🗺️ Icône map */}
        <Ionicons name="map-outline" size={14} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

function NextBusHero() {
  const colors = useColors();
  const departure = getNextDeparture();

  // Service terminé
  if (!departure) {
    return (
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.heroIconCircle}>
          <Ionicons name="moon-outline" size={24} color={colors.mutedForeground} />
        </View>
        <View style={styles.heroTextBlock}>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>
            Service terminé
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.mutedForeground }]}>
            Reprise demain à 05:00
          </Text>
        </View>
      </View>
    );
  }

  // Prochain départ actif
  return (
    <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroBadge}>
          {/* 🗺️ Icône map */}
          <Ionicons name="map" size={14} color={colors.primary} />
          <Text style={[styles.heroBadgeText, { color: colors.primary }]}>
            Prochain départ
          </Text>
        </View>
        <View style={styles.heroLiveDot}>
          <View style={[styles.pulse, { backgroundColor: "#fff" }]} />
          <Text style={styles.heroLiveText}>Live</Text>
        </View>
      </View>

      <View style={styles.heroMainRow}>
        <View>
          <Text style={styles.heroTime}>{departure.label}</Text>
          <Text style={styles.heroTimeSub}>
            dans {departure.minsLeft} minute{departure.minsLeft > 1 ? "s" : ""}
          </Text>
        </View>
        <View style={styles.heroCountdown}>
          <Text style={styles.heroCountdownNum}>{departure.minsLeft}</Text>
          <Text style={styles.heroCountdownUnit}>min</Text>
        </View>
      </View>

      <View style={styles.heroProgressTrack}>
        <View
          style={[
            styles.heroProgressFill,
            {
              width: `${Math.max(5, 100 - (departure.minsLeft / 60) * 100)}%`,
              backgroundColor: "rgba(255,255,255,0.9)",
            },
          ]}
        />
      </View>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  color,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={styles.quickAction}>
      {/* 🟢 Fond vert pour toutes les quick actions */}
      <View style={[styles.quickIcon, { backgroundColor: color + "15" }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.quickLabel, { color: colors.foreground }]}>{label}</Text>
    </Pressable>
  );
}

function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {action && onAction && (
        <Pressable onPress={onAction} style={styles.sectionAction}>
          <Text style={[styles.sectionActionText, { color: colors.primary }]}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.primary} />
        </Pressable>
      )}
    </View>
  );
}

// ─── Écran principal ─────────────────────────────────────

// 🟢 Palette verte pour les cartes
const GREEN_SHADES = [
  "#16a34a", // vert foncé
  "#22c55e", // vert moyen
  "#4ade80", // vert clair
  "#15803d", // vert profond
  "#86efac", // vert pastel
];

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: cities,
    refetch: refetchCities,
    isLoading: citiesLoading,
  } = useGetCities();

  const { data: lignes, refetch: refetchLignes } = useGetLignes({ q: "" });

  const recentLignes = lignes?.slice(0, 3) ?? [];
  const activeCities = (cities ?? []).filter(
    (c) => c.name !== "Dédougou" || c.lignesCount > 0
  );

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
      contentContainerStyle={[
        styles.content,
        { paddingTop: topInset + 16, paddingBottom: bottomInset + 100 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {getGreeting(user?.name)}
          </Text>
          <Text style={[styles.brand, { color: colors.foreground }]}>Moovy</Text>
        </View>
        <Pressable
          onPress={() => router.push("/(tabs)/profil")}
          style={[
            styles.avatarBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Ionicons
            name={user ? "person" : "person-outline"}
            size={20}
            color={colors.primary}
          />
        </Pressable>
      </View>

      {/* ── Recherche ── */}
      <SearchBar onPress={() => router.push("/(tabs)/search")} />

      {/* ── Héro : Prochain bus ── */}
      <NextBusHero />

      {/* ── Actions rapides - 🗺️ icônes maps + 🟢 couleurs vertes ── */}
      <View style={styles.quickActionsRow}>
        <QuickAction
          icon="location-outline"       // 🗺️ map pin
          label="Villes"
          color="#16a34a"               // 🟢 vert
          onPress={() => router.push("/(tabs)/lignes")}
        />
        <QuickAction
          icon="map-outline"            // 🗺️ carte
          label="Lignes"
          color="#22c55e"               // 🟢 vert
          onPress={() => router.push("/(tabs)/lignes")}
        />
        <QuickAction
          icon="navigate-outline"       // 🗺️ navigation
          label="Horaires"
          color="#15803d"               // 🟢 vert foncé
          onPress={() => router.push("/(tabs)/lignes")}
        />
        <QuickAction
          icon="pin-outline"            // 🗺️ épingle
          label="Favoris"
          color="#4ade80"               // 🟢 vert clair
          onPress={() => router.push("/(tabs)/profil")}
        />
      </View>

      {/* ── Villes populaires ── */}
      <View style={styles.section}>
        <SectionHeader
          title="Villes desservies"
          action="Tout voir"
          onAction={() => router.push("/(tabs)/lignes")}
        />

        {citiesLoading ? (
          <View style={styles.citiesRow}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[styles.citySkeleton, { backgroundColor: colors.muted }]}
              />
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.citiesScroll}
          >
            {activeCities.map((city, index) => (
              <CityCard
                key={city.id}
                city={city}
                index={index}
                // 🟢 Forcer la couleur verte selon l'index
                onPress={() =>
                  router.push({
                    pathname: "/city/[id]",
                    params: { id: city.id, name: city.name },
                  })
                }
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* ── Lignes récentes ── */}
      {recentLignes.length > 0 && (
        <View style={styles.section}>
          <SectionHeader
            title="À découvrir"
            action="Explorer"
            onAction={() => router.push("/(tabs)/lignes")}
          />
          <View style={styles.linesList}>
            {recentLignes.map((ligne) => (
              <LineCard
                key={ligne.id}
                ligne={ligne}
                compact
                onPress={() =>
                  router.push({
                    pathname: "/line/[id]",
                    params: { id: ligne.id },
                  })
                }
              />
            ))}
          </View>
        </View>
      )}

      {/* ── Contribution ── */}
      <Pressable
        onPress={() => router.push("/contribute")}
        style={[
          styles.contributeCard,
          // 🟢 Carte contribution verte
          { backgroundColor: "#16a34a", borderColor: "#15803d" },
        ]}
      >
        <View style={[styles.contributeIcon, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
          {/* 🗺️ Icône map pour contribution */}
          <Ionicons name="map" size={18} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.contributeTitle, { color: "#fff" }]}>Contribuer</Text>
          <Text style={[styles.contributeSub, { color: "rgba(255,255,255,0.8)" }]}>
            Signaler une erreur ou ajouter un arrêt
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.8)" />
      </Pressable>
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 24 },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  greeting: { fontSize: 15, fontFamily: "Inter_500Medium", marginBottom: 4 },
  brand: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.8 },
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  searchPlaceholder: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  searchShortcut: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  heroCard: {
    padding: 22,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  heroBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  heroLiveDot: { flexDirection: "row", alignItems: "center", gap: 6 },
  pulse: { width: 8, height: 8, borderRadius: 4, opacity: 0.9 },
  heroLiveText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.9)",
  },
  heroMainRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  heroTime: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -1,
  },
  heroTimeSub: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.75)",
    marginTop: 4,
  },
  heroCountdown: { alignItems: "flex-end" },
  heroCountdownNum: {
    fontSize: 40,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -2,
    lineHeight: 42,
  },
  heroCountdownUnit: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.75)",
  },
  heroProgressTrack: {
    height: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 2,
    overflow: "hidden",
  },
  heroProgressFill: { height: "100%", borderRadius: 2 },

  heroIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.04)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTextBlock: { gap: 4 },
  heroTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  heroSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },

  quickActionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  quickAction: { alignItems: "center", gap: 8, minWidth: 64 },
  quickIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },

  section: { gap: 14 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sectionAction: { flexDirection: "row", alignItems: "center", gap: 2 },
  sectionActionText: { fontSize: 14, fontFamily: "Inter_500Medium" },

  citiesScroll: { gap: 12, paddingRight: 20 },
  citiesRow: { flexDirection: "row", gap: 12 },
  citySkeleton: { width: 140, height: 100, borderRadius: 16 },

  linesList: { gap: 10 },

  contributeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  contributeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  contributeTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  contributeSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
});
