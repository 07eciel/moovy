import { Ionicons } from "@expo/vector-icons";
import { useUpdateProfile, useChangePassword, useGetContributions } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function SectionTitle({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
      {title.toUpperCase()}
    </Text>
  );
}

function Field({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  secureTextEntry,
  errorMsg,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "phone-pad";
  autoCapitalize?: "none" | "words" | "sentences";
  secureTextEntry?: boolean;
  errorMsg?: string | null;
}) {
  const colors = useColors();
  const [showPw, setShowPw] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
      <View style={[
        styles.inputRow,
        { backgroundColor: colors.card, borderColor: errorMsg ? "#FCA5A5" : colors.border },
      ]}>
        <Ionicons name={icon} size={18} color={colors.mutedForeground} />
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          keyboardType={keyboardType ?? "default"}
          autoCapitalize={autoCapitalize ?? "sentences"}
          secureTextEntry={secureTextEntry && !showPw}
          autoCorrect={false}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setShowPw(v => !v)} hitSlop={8}>
            <Ionicons
              name={showPw ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={colors.mutedForeground}
            />
          </Pressable>
        )}
      </View>
      {errorMsg && (
        <Text style={styles.fieldError}>{errorMsg}</Text>
      )}
    </View>
  );
}

export default function ProfilScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout, updateUser, isAdmin } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);

  const [confirmLogout, setConfirmLogout] = useState(false);

  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const { data: contributions } = useGetContributions({ status: "pending" });
  const pendingCount = contributions?.length ?? 0;

  const topInset = Platform.OS === "web" ? 20 : insets.top;
  const bottomInset = (Platform.OS === "web" ? 34 : insets.bottom) + 100;

  async function handleSaveProfile() {
    setProfileError(null);
    setProfileSuccess(false);
    if (!name.trim()) { setProfileError("Le nom ne peut pas être vide"); return; }
    if (!email.trim() || !email.includes("@")) { setProfileError("Email invalide"); return; }
    try {
      const updated = await updateProfileMutation.mutateAsync({
        data: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
        },
      });
      await updateUser({
        name: updated.name,
        email: updated.email,
        phone: updated.phone ?? undefined,
      });
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? ((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Erreur lors de la sauvegarde")
          : "Impossible de mettre à jour le profil";
      setProfileError(msg);
    }
  }

  async function handleChangePassword() {
    setPwError(null);
    setPwSuccess(false);
    if (!currentPw) { setPwError("Saisissez votre mot de passe actuel"); return; }
    if (newPw.length < 6) { setPwError("Le nouveau mot de passe doit faire au moins 6 caractères"); return; }
    if (newPw !== confirmPw) { setPwError("Les mots de passe ne correspondent pas"); return; }
    try {
      await changePasswordMutation.mutateAsync({
        data: { currentPassword: currentPw, newPassword: newPw },
      });
      setPwSuccess(true);
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? ((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Erreur")
          : "Impossible de changer le mot de passe";
      setPwError(msg);
    }
  }

  if (!user) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background, paddingTop: topInset }]}>
        <Ionicons name="person-circle-outline" size={80} color={colors.primary} />
        <Text style={[styles.guestTitle, { color: colors.foreground }]}>
          Rejoignez la communauté
        </Text>
        <Text style={[styles.guestSub, { color: colors.mutedForeground }]}>
          Connectez-vous pour accéder à votre profil et contribuer
        </Text>
        <Pressable
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/auth/login")}
        >
          <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
            Se connecter
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push("/auth/register")}>
          <Text style={[styles.linkText, { color: colors.primary }]}>Créer un compte</Text>
        </Pressable>
        <Pressable
          onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")}
          style={[styles.backBtn, { top: topInset + 12 }]}
        >
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topInset + 56, paddingBottom: bottomInset }]}
      showsVerticalScrollIndicator={false}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable
        onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")}
        style={[styles.backBtn, { top: topInset + 12 }]}
      >
        <Ionicons name="chevron-back" size={24} color={colors.foreground} />
      </Pressable>

      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
            {user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={[styles.userName, { color: colors.foreground }]}>{user.name}</Text>
          <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
        </View>
        {isAdmin && (
          <View style={[styles.adminBadge, { backgroundColor: colors.accent }]}>
            <Text style={[styles.adminText, { color: colors.accentForeground }]}>Admin</Text>
          </View>
        )}
      </View>

      {isAdmin && (
        <Pressable
          style={[styles.adminBtn, { backgroundColor: colors.accent + "20", borderColor: colors.accent }]}
          onPress={() => router.push("/admin" as never)}
        >
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.accent} />
          <Text style={[styles.adminBtnText, { color: colors.accent }]}>Gestion admin</Text>
          {pendingCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <Text style={[styles.badgeText, { color: colors.accentForeground }]}>{pendingCount}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={16} color={colors.accent} style={{ marginLeft: "auto" }} />
        </Pressable>
      )}

      <View style={styles.block}>
        <SectionTitle title="Informations personnelles" />
        <View style={styles.fieldGroup}>
          <Field
            label="Nom complet"
            icon="person-outline"
            value={name}
            onChangeText={t => { setName(t); setProfileError(null); setProfileSuccess(false); }}
            placeholder="Votre nom complet"
            autoCapitalize="words"
          />
          <Field
            label="Adresse email"
            icon="mail-outline"
            value={email}
            onChangeText={t => { setEmail(t); setProfileError(null); setProfileSuccess(false); }}
            placeholder="votre@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Field
            label="Téléphone"
            icon="call-outline"
            value={phone}
            onChangeText={t => { setPhone(t); setProfileError(null); setProfileSuccess(false); }}
            placeholder="+226 XX XX XX XX"
            keyboardType="phone-pad"
          />
        </View>

        {profileError && (
          <View style={[styles.alertBox, { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" }]}>
            <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
            <Text style={styles.alertErrorText}>{profileError}</Text>
          </View>
        )}
        {profileSuccess && (
          <View style={[styles.alertBox, { backgroundColor: "#DCFCE7", borderColor: "#86EFAC" }]}>
            <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
            <Text style={styles.alertSuccessText}>Profil mis à jour avec succès</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: updateProfileMutation.isPending ? colors.mutedForeground : colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={handleSaveProfile}
          disabled={updateProfileMutation.isPending}
        >
          {updateProfileMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
              Enregistrer
            </Text>
          )}
        </Pressable>
      </View>

      <View style={styles.block}>
        <SectionTitle title="Sécurité" />
        <View style={styles.fieldGroup}>
          <Field
            label="Mot de passe actuel"
            icon="lock-closed-outline"
            value={currentPw}
            onChangeText={t => { setCurrentPw(t); setPwError(null); setPwSuccess(false); }}
            placeholder="••••••••"
            secureTextEntry
          />
          <Field
            label="Nouveau mot de passe"
            icon="lock-open-outline"
            value={newPw}
            onChangeText={t => { setNewPw(t); setPwError(null); setPwSuccess(false); }}
            placeholder="Min. 6 caractères"
            secureTextEntry
          />
          <Field
            label="Confirmer le nouveau mot de passe"
            icon="checkmark-circle-outline"
            value={confirmPw}
            onChangeText={t => { setConfirmPw(t); setPwError(null); setPwSuccess(false); }}
            placeholder="Répétez le mot de passe"
            secureTextEntry
          />
        </View>

        {pwError && (
          <View style={[styles.alertBox, { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" }]}>
            <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
            <Text style={styles.alertErrorText}>{pwError}</Text>
          </View>
        )}
        {pwSuccess && (
          <View style={[styles.alertBox, { backgroundColor: "#DCFCE7", borderColor: "#86EFAC" }]}>
            <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
            <Text style={styles.alertSuccessText}>Mot de passe modifié avec succès</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.outlineBtn,
            { borderColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={handleChangePassword}
          disabled={changePasswordMutation.isPending}
        >
          {changePasswordMutation.isPending ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[styles.outlineBtnText, { color: colors.primary }]}>
              Changer le mot de passe
            </Text>
          )}
        </Pressable>
      </View>

      <View style={styles.block}>
        <SectionTitle title="Compte" />
        {!confirmLogout ? (
          <Pressable
            style={[styles.dangerBtn, { borderColor: "#FCA5A5" }]}
            onPress={() => setConfirmLogout(true)}
          >
            <Ionicons name="log-out-outline" size={18} color="#DC2626" />
            <Text style={styles.dangerBtnText}>Se déconnecter</Text>
          </Pressable>
        ) : (
          <View style={[styles.confirmBox, { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" }]}>
            <Text style={[styles.confirmText, { color: "#DC2626" }]}>
              Confirmer la déconnexion ?
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                style={[styles.confirmYes, { backgroundColor: "#DC2626" }]}
                onPress={logout}
              >
                <Text style={styles.confirmYesText}>Déconnecter</Text>
              </Pressable>
              <Pressable
                style={[styles.confirmNo, { borderColor: colors.border }]}
                onPress={() => setConfirmLogout(false)}
              >
                <Text style={[styles.confirmNoText, { color: colors.foreground }]}>Annuler</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 32,
  },
  content: { paddingHorizontal: 20, gap: 28 },
  backBtn: {
    position: "absolute",
    left: 16,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  avatarSection: { flexDirection: "row", alignItems: "center", gap: 14, flexWrap: "wrap" },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontSize: 26, fontFamily: "Inter_700Bold" },
  userName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  userEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  adminBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  adminText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  adminBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  adminBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  block: { gap: 12 },
  sectionTitle: {
    fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 2,
  },
  fieldGroup: { gap: 12 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 14, borderWidth: 1.5,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0, margin: 0 },
  fieldError: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#DC2626" },
  alertBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 10, borderWidth: 1,
  },
  alertErrorText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#DC2626" },
  alertSuccessText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#16A34A" },
  primaryBtn: {
    paddingVertical: 16, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  primaryBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  outlineBtn: {
    paddingVertical: 15, borderRadius: 14,
    alignItems: "center", borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dangerBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 15, borderRadius: 14, borderWidth: 1.5,
  },
  dangerBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#DC2626" },
  confirmBox: { padding: 14, borderRadius: 14, borderWidth: 1.5, gap: 12 },
  confirmText: { fontSize: 15, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  confirmRow: { flexDirection: "row", gap: 10 },
  confirmYes: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  confirmYesText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  confirmNo: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    alignItems: "center", justifyContent: "center", borderWidth: 1.5,
  },
  confirmNoText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  guestTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  guestSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  linkText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
