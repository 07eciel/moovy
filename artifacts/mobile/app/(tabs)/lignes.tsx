import { useGetCities, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineCard } from "@/components/LineCard";
import { SearchBar } from "@/components/SearchBar";
import { useColors } from "@/hooks/useColors";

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

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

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
                backgroundColor: !selectedCityId ? colors.primary : colors.muted,
                borderColor: !selectedCityId ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setSelectedCityId(null)}
          >
            <Text
              style={[
                styles.chipText,
                { color: !selectedCityId ? colors.primaryForeground : colors.mutedForeground },
              ]}
            >
              Toutes
            </Text>
          </Pressable>
          {(cities ?? []).map(city => (
            <Pressable
              key={city.id}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedCityId === city.id ? colors.primary : colors.muted,
                  borderColor: selectedCityId === city.id ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                setSelectedCityId(city.id);
                setSearch("");
              }}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color:
                      selectedCityId === city.id
                        ? colors.primaryForeground
                        : colors.mutedForeground,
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
      ) : (
        <FlatList
          data={lignes ?? []}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => (
            <LineCard
              ligne={item}
              onPress={() =>
                router.push({ pathname: "/line/[id]", params: { id: item.id } })
              }
            />
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomInset + 100 },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(lignes && lignes.length > 0)}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucune ligne trouvée
              </Text>
            </View>
          }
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
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  filterRow: { gap: 8, paddingRight: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { padding: 16, gap: 8 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 60 },
  emptyText: { fontSize: 16, fontFamily: "Inter_400Regular" },
});
