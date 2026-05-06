import { Ionicons } from "@expo/vector-icons";
import {
  useGetContributions,
  useGetLignes,
  useGetCities,
  useUpdateContribution,
  useDeleteLigne,
  getGetContributionsQueryKey,
  getGetLignesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function AdminScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"contributions" | "lignes">("contributions");

  const { data: contributions, isLoading: contribLoading } = useGetContributions({ status: "pending" });
  const { data: lignes, isLoading: lignesLoading } = useGetLignes({});
  const { data: cities } = useGetCities();

  const updateContrib = useUpdateContribution();
  const deleteLigne = useDeleteLigne();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (!isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 80 }}>
          Accès réservé aux administrateurs
        </Text>
      </View>
    );
  }

  async function handleApprove(id: number) {
    await updateContrib.mutateAsync({ id, data: { status: "approved" } });
    queryClient.invalidateQueries({ queryKey: getGetContributionsQueryKey({ status: "pending" }) });
  }

  async function handleReject(id: number) {
    await updateContrib.mutateAsync({ id, data: { status: "rejected" } });
    queryClient.invalidateQueries({ queryKey: getGetContributionsQueryKey({ status: "pending" }) });
  }

  async function handleDeleteLigne(id: number, nom: string) {
    Alert.alert("Supprimer", `Supprimer la ligne "${nom}" ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer", style: "destructive", onPress: async () => {
          await deleteLigne.mutateAsync({ id });
          queryClient.invalidateQueries({ queryKey: getGetLignesQueryKey() });
        },
      },
    ]);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topInset + 8, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Administration</Text>
        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/admin/create-ligne")}
        >
          <Ionicons name="add" size={20} color={colors.primaryForeground} />
        </Pressable>
      </View>

      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {(["contributions", "lignes"] as const).map(tab => (
          <Pressable
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab ? colors.primary : colors.mutedForeground },
              ]}
            >
              {tab === "contributions"
                ? `Contributions (${contributions?.length ?? 0})`
                : `Lignes (${lignes?.length ?? 0})`}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: bottomInset + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "contributions" ? (
          contribLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          ) : contributions?.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="checkmark-circle-outline" size={40} color={colors.primary} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucune contribution en attente
              </Text>
            </View>
          ) : (
            contributions?.map(c => (
              <View key={c.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.typeBadge, { backgroundColor: colors.muted }]}>
                    <Text style={[styles.typeText, { color: colors.primary }]}>{c.type}</Text>
                  </View>
                  <Text style={[styles.userName, { color: colors.mutedForeground }]}>{c.userName}</Text>
                </View>
                <Text style={[styles.cardContent, { color: colors.foreground }]}>{c.content}</Text>
                <View style={styles.cardActions}>
                  <Pressable
                    style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                    onPress={() => handleApprove(c.id)}
                    disabled={updateContrib.isPending}
                  >
                    <Ionicons name="checkmark" size={16} color={colors.primaryForeground} />
                    <Text style={[styles.actionText, { color: colors.primaryForeground }]}>Approuver</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionBtn, { backgroundColor: colors.muted, borderColor: colors.border, borderWidth: 1 }]}
                    onPress={() => handleReject(c.id)}
                    disabled={updateContrib.isPending}
                  >
                    <Ionicons name="close" size={16} color={colors.destructive} />
                    <Text style={[styles.actionText, { color: colors.destructive }]}>Rejeter</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )
        ) : (
          lignesLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          ) : (
            lignes?.map(l => {
              const city = cities?.find(c => c.id === l.cityId);
              return (
                <View key={l.id} style={[styles.ligneItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.ligneBadge, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.ligneNum, { color: colors.primaryForeground }]}>{l.numero}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.ligneNom, { color: colors.foreground }]} numberOfLines={1}>{l.nom}</Text>
                    <Text style={[styles.ligneCity, { color: colors.mutedForeground }]}>{city?.name ?? ""}</Text>
                  </View>
                  <Pressable
                    onPress={() => router.push({ pathname: "/admin/create-ligne" })}
                    style={styles.editBtn}
                  >
                    <Ionicons name="pencil-outline" size={18} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDeleteLigne(l.id, l.nom)}
                    style={styles.editBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.destructive} />
                  </Pressable>
                </View>
              );
            })
          )
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, fontSize: 20, fontFamily: "Inter_700Bold" },
  addBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center" },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  listContent: { padding: 16, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 10 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  typeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  userName: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  cardActions: { flexDirection: "row", gap: 8 },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 10, borderRadius: 10,
  },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  ligneItem: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderRadius: 12, borderWidth: 1.5, padding: 12,
  },
  ligneBadge: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  ligneNum: { fontSize: 11, fontFamily: "Inter_700Bold" },
  ligneNom: { fontSize: 13, fontFamily: "Inter_500Medium" },
  ligneCity: { fontSize: 11, fontFamily: "Inter_400Regular" },
  editBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
