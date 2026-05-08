import { Ionicons } from "@expo/vector-icons";
import { useGetCities, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SectionList,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineCard } from "@/components/LineCard";
import { SearchBar } from "@/components/SearchBar";
import { Ligne } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

function sortNumero(a: string, b: string): number {
  const toNum = (s: string) => {
    const n = parseInt(s, 10);
    return isNaN(n) ? Infinity : n;
  };
  const na = toNum(a);
  const nb = toNum(b);
  if (na !== nb) return na - nb;
  return a.localeCompare(b);
}

export default function LignesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const { data: cities } = useGetCities();
  const { data: lignes, isLoading } = useGetLignes({
    cityId: selectedCityId ?? undefined,
    q: search || undefined,
  });

  const topInset = Platform.OS === "web" ? 20 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const sections = useMemo(() => {
    if (!lignes) return [];
    const sorted = [...lignes].sort((a, b) => {
      const cityCompare = a.cityName.localeCompare(b.cityName, "fr");
      if (cityCompare !== 0) return cityCompare;
      return sortNumero(a.numero, b.numero);
    });

    const grouped: Record<string, Ligne[]> = {};
    for (const ligne of sorted) {
      if (!grouped[ligne.cityName]) grouped[ligne.cityName] = [];
      grouped[ligne.cityName].push(ligne as Ligne);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b, "fr"))
      .map(([city, data]) => ({ title: city, data }));
  }, [lignes]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topInset + 16,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Lignes</Text>
        <SearchBar
          value={search}
          onChangeText={text => {
            setSearch(text);
            setSelectedCityId(null);
          }}
          placeholder="Ligne, arrêt, ville..."
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            style={[
              styles.chip,
              {
                backgroundColor: !selectedCityId ? colors.primary : "transparent",
                borderColor: colors.primary,
              },
            ]}
            onPress={() => setSelectedCityId(null)}
          >
            <Ionicons
              name="map-outline"
              size={13}
              color={!selectedCityId ? colors.primaryForeground : colors.primary}
            />
            <Text
              style={[
                styles.chipText,
                { color: !selectedCityId ? colors.primaryForeground : colors.primary },
              ]}
            >
              Toutes
            </Text>
          </Pressable>
          {(cities ?? []).filter(c => c.lignesCount > 0).map(city => (
            <Pressable
              key={city.id}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedCityId === city.id ? colors.primary : "transparent",
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => {
                setSelectedCityId(city.id);
                setSearch("");
              }}
            >
              <Ionicons
                name="navigate-outline"
                size={13}
                color={selectedCityId === city.id ? colors.primaryForeground : colors.primary}
              />
              <Text
                style={[
                  styles.chipText,
                  {
                    color: selectedCityId === city.id
                      ? colors.primaryForeground
                      : colors.primary,
                  },
                ]}
              >
                {city.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : sections.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="map-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Aucune ligne trouvée
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => (
            <LineCard
              ligne={item}
              onPress={() =>
                router.push({ pathname: "/line/[id]", params: { id: item.id } })
              }
            />
          )}
          renderSectionHeader={({ section }) => (
            <View
              style={[
                styles.sectionHeader,
                { backgroundColor: colors.background, borderBottomColor: colors.border },
              ]}
            >
              <Ionicons name="navigate-circle" size={16} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                {section.title}
              </Text>
              <View style={[styles.sectionBadge, { backgroundColor: colors.primary + "18" }]}>
                <Text style={[styles.sectionCount, { color: colors.primary }]}>
                  {section.data.length}
                </Text>
              </View>
            </View>
          )}
          contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 100 }]}
          stickySectionHeadersEnabled
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  filterRow: { gap: 8, paddingRight: 16 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontSize: 16, fontFamily: "Inter_400Regular" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    marginHorizontal: -16,
  },
  sectionTitle: { fontSize: 14, fontFamily: "Inter_700Bold", flex: 1 },
  sectionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  sectionCount: { fontSize: 12, fontFamily: "Inter_700Bold" },
});
