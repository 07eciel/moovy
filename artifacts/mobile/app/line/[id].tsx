import { Ionicons } from "@expo/vector-icons";
import { useGetLigne } from "@workspace/api-client-react";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

export default function LineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"arrets" | "horaires">("arrets");

  const { data: ligne, isLoading } = useGetLigne(Number(id));

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!ligne) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground }}>Ligne non trouvée</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          { paddingTop: topInset + 8, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <View style={styles.topBarContent}>
          <View style={[styles.numBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.numText, { color: colors.primaryForeground }]}>
              {ligne.numero}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.ligneName, { color: colors.foreground }]} numberOfLines={2}>
              {ligne.nom}
            </Text>
            <Text style={[styles.cityName, { color: colors.mutedForeground }]}>
              {ligne.cityName}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.tabs}>
        <Pressable
          style={[
            styles.tab,
            activeTab === "arrets" && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab("arrets")}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === "arrets" ? colors.primary : colors.mutedForeground },
            ]}
          >
            Arrêts ({ligne.arrets.length})
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.tab,
            activeTab === "horaires" && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab("horaires")}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === "horaires" ? colors.primary : colors.mutedForeground },
            ]}
          >
            Horaires ({ligne.horaires.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomInset + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "arrets" ? (
          <View style={styles.arretsList}>
            {ligne.arrets.map((arret, index) => (
              <View key={arret.id} style={styles.arretRow}>
                <View style={styles.timeline}>
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor:
                          index === 0 || index === ligne.arrets.length - 1
                            ? colors.primary
                            : colors.border,
                        borderColor: colors.primary,
                      },
                    ]}
                  />
                  {index < ligne.arrets.length - 1 && (
                    <View style={[styles.line, { backgroundColor: colors.border }]} />
                  )}
                </View>
                <View
                  style={[
                    styles.arretCard,
                    {
                      backgroundColor: colors.card,
                      borderColor:
                        index === 0 || index === ligne.arrets.length - 1
                          ? colors.primary
                          : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.arretNom, { color: colors.foreground }]}>{arret.nom}</Text>
                  <Text style={[styles.arretOrder, { color: colors.mutedForeground }]}>
                    Arrêt {arret.ordre}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.horairesGrid}>
            {ligne.horaires.map((h, i) => (
              <View
                key={i}
                style={[styles.horaireBadge, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Ionicons name="time-outline" size={14} color={colors.primary} />
                <Text style={[styles.horaireText, { color: colors.foreground }]}>{h}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  topBarContent: { flexDirection: "row", alignItems: "center", gap: 12 },
  numBadge: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  numText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  ligneName: { fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  cityName: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  scrollContent: { padding: 16, gap: 0 },
  arretsList: { gap: 0 },
  arretRow: { flexDirection: "row", gap: 12 },
  timeline: { width: 20, alignItems: "center" },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    marginTop: 16,
  },
  line: { width: 2, flex: 1, marginTop: 4 },
  arretCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 12,
    marginBottom: 8,
  },
  arretNom: { fontSize: 14, fontFamily: "Inter_500Medium" },
  arretOrder: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  horairesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  horaireBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  horaireText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
