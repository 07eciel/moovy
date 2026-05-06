import { Ionicons } from "@expo/vector-icons";
import { useGetCities, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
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
import { NextBusBadge } from "@/components/NextBusBadge";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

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

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: topInset + 16,
          paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 100,
        },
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
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {user ? `Bonjour, ${user.name.split(" ")[0]}` : "Bienvenue sur"}
          </Text>
          <Text style={[styles.appName, { color: colors.foreground }]}>MOOVY</Text>
        </View>
        <Pressable
          style={[styles.profileBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push("/(tabs)/profil")}
        >
          <Ionicons name={user ? "person" : "person-outline"} size={20} color={colors.primary} />
        </Pressable>
      </View>

      <NextBusBadge />

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Villes</Text>
        {citiesLoading ? (
          <View style={styles.loadingRow}>
            {[0, 1, 2].map(i => (
              <View
                key={i}
                style={[styles.skeleton, { backgroundColor: colors.muted, flex: 1 }]}
              />
            ))}
          </View>
        ) : (
          <View style={styles.citiesGrid}>
            {(cities ?? []).map((city, index) => (
              <CityCard
                key={city.id}
                city={city}
                index={index}
                onPress={() =>
                  router.push({
                    pathname: "/city/[id]",
                    params: { id: city.id, name: city.name },
                  })
                }
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Lignes récentes</Text>
          <Pressable onPress={() => router.push("/(tabs)/lignes")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>Voir tout</Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: -1 },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  seeAll: { fontSize: 14, fontFamily: "Inter_500Medium" },
  citiesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  linesList: { gap: 8 },
  loadingRow: { flexDirection: "row", gap: 10 },
  skeleton: {
    height: 130,
    borderRadius: 16,
  },
});
