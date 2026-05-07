import { Ionicons } from "@expo/vector-icons";
import { useGetCities, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CityCard } from "@/components/CityCard";
import { LineCard } from "@/components/LineCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function NextBusWidget() {
  const colors = useColors();

  const hours = [5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22];
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const next = hours.find(h => h * 60 > nowMins);

  if (!next) {
    return (
      <View style={[styles.busWidget, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <View style={styles.busWidgetLeft}>
          <Ionicons name="moon-outline" size={20} color={colors.mutedForeground} />
          <Text style={[styles.busWidgetLabel, { color: colors.mutedForeground }]}>
            Service terminé pour aujourd'hui
          </Text>
        </View>
        <Text style={[styles.busWidgetSub, { color: colors.mutedForeground }]}>Reprend à 05:00</Text>
      </View>
    );
  }

  const minsLeft = next * 60 - nowMins;
  const h = String(next).padStart(2, "0");

  return (
    <View style={[styles.busWidget, { backgroundColor: colors.primary }]}>
      <View style={styles.busWidgetLeft}>
        <View style={styles.busIconBg}>
          <Ionicons name="bus" size={18} color={colors.primary} />
        </View>
        <View>
          <Text style={[styles.busWidgetLabel, { color: "rgba(255,255,255,0.8)" }]}>
            Prochain départ
          </Text>
          <Text style={styles.busWidgetTime}>{h}:00</Text>
        </View>
      </View>
      <View style={styles.busWidgetRight}>
        <Text style={styles.busWidgetMins}>{minsLeft}</Text>
        <Text style={[styles.busWidgetLabel, { color: "rgba(255,255,255,0.8)" }]}>min</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: cities, refetch: refetchCities, isLoading: citiesLoading } = useGetCities();
  const { data: lignes, refetch: refetchLignes } = useGetLignes({ q: "" });

  const recentLignes = lignes?.slice(0, 5) ?? [];

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([refetchCities(), refetchLignes()]);
    setRefreshing(false);
  }

  const topInset = Platform.OS === "web" ? 20 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topInset + 20, paddingBottom: bottomInset + 110 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {user ? `Bonjour, ${user.name.split(" ")[0]} 👋` : "Bienvenue sur"}
          </Text>
          <Text style={[styles.appName, { color: colors.foreground }]}>MOOVY</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            Transport SOTRACO · Burkina Faso
          </Text>
        </View>
        <Pressable
          style={[styles.profileBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push("/(tabs)/profil")}
        >
          <Ionicons
            name={user ? "person" : "person-outline"}
            size={20}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <NextBusWidget />

      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {cities?.reduce((s, c) => s + c.lignesCount, 0) ?? "—"}
          </Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Lignes</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.accent }]}>
          <Text style={[styles.statValue, { color: colors.accentForeground }]}>
            {cities?.filter(c => c.lignesCount > 0).length ?? "—"}
          </Text>
          <Text style={[styles.statLabel, { color: colors.accentForeground }]}>Villes</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.primary }]}>18</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Départs/j</Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Villes</Text>
          <View style={[styles.sectionBadge, { backgroundColor: colors.muted }]}>
            <Text style={[styles.sectionBadgeText, { color: colors.mutedForeground }]}>
              {cities?.length ?? 0}
            </Text>
          </View>
        </View>

        {citiesLoading ? (
          <View style={styles.citiesGrid}>
            {[0, 1, 2, 3].map(i => (
              <View key={i} style={[styles.citySkeletonCard, { backgroundColor: colors.muted, flex: 1 }]} />
            ))}
          </View>
        ) : (
          <View style={styles.citiesGrid}>
            {(cities ?? []).filter(c => c.name !== "Dédougou" || c.lignesCount > 0).map((city, index) => (
              <CityCard
                key={city.id}
                city={city}
                index={index}
                onPress={() =>
                  router.push({ pathname: "/city/[id]", params: { id: city.id, name: city.name } })
                }
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Lignes récentes</Text>
          <Pressable
            style={styles.seeAllBtn}
            onPress={() => router.push("/(tabs)/lignes")}
          >
            <Text style={[styles.seeAll, { color: colors.primary }]}>Voir tout</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </Pressable>
        </View>
        <View style={styles.linesList}>
          {recentLignes.map(ligne => (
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

      <Pressable
        style={[styles.contributeCard, { backgroundColor: colors.muted, borderColor: colors.border }]}
        onPress={() => router.push("/contribute")}
      >
        <View style={[styles.contributeIcon, { backgroundColor: colors.accent }]}>
          <Ionicons name="pencil" size={18} color={colors.accentForeground} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.contributeTitle, { color: colors.foreground }]}>
            Contribuer aux données
          </Text>
          <Text style={[styles.contributeSub, { color: colors.mutedForeground }]}>
            Signalez une erreur ou ajoutez un arrêt manquant
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 28 },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  headerText: { gap: 2 },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular" },
  appName: { fontSize: 38, fontFamily: "Inter_700Bold", letterSpacing: -1.5, lineHeight: 44 },
  tagline: { fontSize: 13, fontFamily: "Inter_400Regular" },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    marginTop: 6,
  },

  busWidget: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    borderRadius: 20,
    borderWidth: 0,
  },
  busWidgetLeft: { flexDirection: "row", alignItems: "center", gap: 14 },
  busIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  busWidgetLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  busWidgetTime: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.5 },
  busWidgetRight: { alignItems: "center" },
  busWidgetMins: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -1 },
  busWidgetSub: { fontSize: 12, fontFamily: "Inter_400Regular" },

  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    gap: 4,
  },
  statValue: { fontSize: 24, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },

  section: { gap: 14 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  sectionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  sectionBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  seeAllBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAll: { fontSize: 14, fontFamily: "Inter_500Medium" },

  citiesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  citySkeletonCard: { height: 130, borderRadius: 16, minWidth: 130 },

  linesList: { gap: 10 },

  contributeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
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
