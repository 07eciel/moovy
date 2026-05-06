import { Ionicons } from "@expo/vector-icons";
import { useGetContributions } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React from "react";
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

function MenuItem({
  icon,
  label,
  onPress,
  destructive = false,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  badge?: number;
}) {
  const colors = useColors();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.menuItem,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
      ]}
      onPress={onPress}
    >
      <Ionicons
        name={icon}
        size={20}
        color={destructive ? colors.destructive : colors.primary}
      />
      <Text
        style={[
          styles.menuLabel,
          { color: destructive ? colors.destructive : colors.foreground },
        ]}
      >
        {label}
      </Text>
      {badge != null && badge > 0 && (
        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
          <Text style={[styles.badgeText, { color: colors.accentForeground }]}>{badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function ProfilScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout, isAdmin } = useAuth();
  const { data: contributions } = useGetContributions({ status: "pending" });
  const pendingCount = contributions?.length ?? 0;

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  function handleLogout() {
    Alert.alert("Déconnexion", "Êtes-vous sûr de vouloir vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Déconnexion", style: "destructive", onPress: logout },
    ]);
  }

  if (!user) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          {
            backgroundColor: colors.background,
            paddingTop: topInset,
            paddingBottom: bottomInset + 100,
          },
        ]}
      >
        <Ionicons name="person-circle-outline" size={80} color={colors.primary} />
        <Text style={[styles.guestTitle, { color: colors.foreground }]}>
          Rejoignez la communauté
        </Text>
        <Text style={[styles.guestSub, { color: colors.mutedForeground }]}>
          Connectez-vous pour contribuer et améliorer les données
        </Text>
        <Pressable
          style={[styles.loginBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/auth/login")}
        >
          <Text style={[styles.loginBtnText, { color: colors.primaryForeground }]}>
            Se connecter
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push("/auth/register")}>
          <Text style={[styles.registerLink, { color: colors.primary }]}>
            Créer un compte
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topInset + 16, paddingBottom: bottomInset + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
          {user.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <Text style={[styles.userName, { color: colors.foreground }]}>{user.name}</Text>
      <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
      {isAdmin && (
        <View style={[styles.adminBadge, { backgroundColor: colors.accent }]}>
          <Text style={[styles.adminText, { color: colors.accentForeground }]}>Admin</Text>
        </View>
      )}

      <View style={styles.menu}>
        <MenuItem
          icon="add-circle-outline"
          label="Contribuer"
          onPress={() => router.push("/contribute")}
        />
        {isAdmin && (
          <>
            <MenuItem
              icon="shield-checkmark-outline"
              label="Gestion admin"
              onPress={() => router.push("/admin" as never)}
              badge={pendingCount}
            />
          </>
        )}
        <MenuItem
          icon="log-out-outline"
          label="Déconnexion"
          onPress={handleLogout}
          destructive
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContent: { alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32 },
  content: { alignItems: "center", paddingHorizontal: 24, gap: 10 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarText: { fontSize: 32, fontFamily: "Inter_700Bold" },
  userName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  userEmail: { fontSize: 14, fontFamily: "Inter_400Regular" },
  adminBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 4,
  },
  adminText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  menu: { width: "100%", gap: 10, marginTop: 20 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  guestTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  guestSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  loginBtn: {
    width: "100%",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  loginBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  registerLink: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
