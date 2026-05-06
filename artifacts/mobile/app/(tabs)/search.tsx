import { useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineCard } from "@/components/LineCard";
import { SearchBar } from "@/components/SearchBar";
import { useColors } from "@/hooks/useColors";
import { Ionicons } from "@expo/vector-icons";

export default function SearchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const { data: results, isLoading } = useGetLignes({ q: query || undefined });

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topInset + 16,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Recherche</Text>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Ligne, arrêt, numéro..."
        />
      </View>

      {!query ? (
        <View style={styles.placeholder}>
          <Ionicons name="search-outline" size={48} color={colors.mutedForeground} />
          <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>
            Trouvez votre ligne
          </Text>
          <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
            Tapez un numéro de ligne, un arrêt, ou le nom d'une destination
          </Text>
        </View>
      ) : isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={results ?? []}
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
          scrollEnabled={!!(results && results.length > 0)}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="bus-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucun résultat pour "{query}"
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
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 12,
  },
  placeholderTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  placeholderText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, gap: 8 },
  empty: { alignItems: "center", paddingTop: 40, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
