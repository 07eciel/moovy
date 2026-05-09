import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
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
import {
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

// ─── Password strength ───────────────────────────────────────────────────────
function validatePassword(pw: string): string | null {
  if (pw.length < 8) return "Au moins 8 caractères";
  if (!/[A-Z]/.test(pw)) return "Au moins une majuscule";
  if (!/[0-9]/.test(pw)) return "Au moins un chiffre";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Au moins un caractère spécial (!@#$…)";
  return null;
}

// ─── Phone validation (Burkina) ───────────────────────────────────────────────
function validateBurkinaPhone(digits: string): string | null {
  if (digits.length === 0) return null; // facultatif
  if (!/^\d{8}$/.test(digits)) return "Numéro invalide (8 chiffres requis)";
  // Préfixes opérateurs BF : 05/06/07 (Moov), 01/02/03 (Orange), 70/71/72/73/74/75/76/77/78/79 (Telecel)
  const prefix2 = digits.slice(0, 2);
  const validPrefixes = ["05","06","07","01","02","03","70","71","72","73","74","75","76","77","78","79","20","25","50","55"];
  if (!validPrefixes.includes(prefix2)) return "Préfixe non reconnu (puce burkinabè requise)";
  return null;
}

// ─── Components ──────────────────────────────────────────────────────────────
function SectionTitle({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
      {title.toUpperCase()}
    </Text>
  );
}

function Field({
  label, icon, value, onChangeText, placeholder,
  keyboardType, autoCapitalize, secureTextEntry, errorMsg,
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
      {errorMsg ? <Text style={styles.fieldError}>{errorMsg}</Text> : null}
    </View>
  );
}

function PhoneField({
  value, onChangeText, errorMsg,
}: {
  value: string;
  onChangeText: (t: string) => void;
  errorMsg?: string | null;
}) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Téléphone</Text>
      <View style={[
        styles.inputRow,
        { backgroundColor: colors.card, borderColor: errorMsg ? "#FCA5A5" : colors.border },
      ]}>
        {/* Drapeau + indicatif fixe */}
        <View style={styles.phonePrefix}>
          <Text style={styles.flagEmoji}>🇧🇫</Text>
          <Text style={[styles.dialCode, { color: colors.foreground }]}>+226</Text>
          <View style={[styles.phoneDivider, { backgroundColor: colors.border }]} />
        </View>
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          value={value}
          onChangeText={t => onChangeText(t.replace(/\D/g, "").slice(0, 8))}
          placeholder="XX XX XX XX"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="phone-pad"
          maxLength={8}
        />
        <Ionicons name="call-outline" size={18} color={colors.mutedForeground} />
      </View>
      {errorMsg
        ? <Text style={styles.fieldError}>{errorMsg}</Text>
        : <Text style={[styles.fieldHint, { color: colors.mutedForeground }]}>
            Puces Moov, Orange ou Telecel BF uniquement
          </Text>
      }
    </View>
  );
}

function AlertBox({ type, msg }: { type: "error" | "success"; msg: string }) {
  const colors = useColors();
  return (
    <View style={[
      styles.alertBox,
      type === "error"
        ? { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" }
        : { backgroundColor: "#F0FDF4", borderColor: "#86EFAC" },
    ]}>
      <Ionicons
        name={type === "error" ? "alert-circle-outline" : "checkmark-circle-outline"}
        size={18}
        color={type === "error" ? "#DC2626" : "#16A34A"}
      />
      <Text style={type === "error" ? styles.alertErrorText : styles.alertSuccessText}>
        {msg}
      </Text>
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function ProfilScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, firebaseUser, logout, updateUser } = useAuth();

  // Profile form
  const [name, setName] = useState(user?.name ?? "");
  const [email] = useState(user?.email ?? ""); // email not editable (Firebase)
  const [phone, setPhone] = useState(user?.phone?.replace("+226", "") ?? "");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Password form
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [newPwError, setNewPwError] = useState<string | null>(null);
  const [confirmPwError, setConfirmPwError] = useState<string | null>(null);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);

  // Logout confirm
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // ── Guest view ──
  if (!user) {
    return (
      <View style={[styles.guestContainer, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
        <Ionicons name="person-circle-outline" size={80} color={colors.mutedForeground} />
        <Text style={[styles.guestTitle, { color: colors.foreground }]}>Mon profil</Text>
        <Text style={[styles.guestSub, { color: colors.mutedForeground }]}>
          Connectez-vous pour accéder à votre profil et gérer vos contributions.
        </Text>
        <Pressable
          style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 8 }]}
          onPress={() => router.push("/auth/login")}
        >
          <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
            Se connecter
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push("/auth/register")}>
          <Text style={[styles.linkText, { color: colors.primary }]}>
            Créer un compte
          </Text>
        </Pressable>
      </View>
    );
  }

  // ── Save profile ──
  async function handleSaveProfile() {
    const phoneErr = validateBurkinaPhone(phone);
    setPhoneError(phoneErr);
    if (phoneErr) return;

    setProfileLoading(true);
    setProfileError(null);
    setProfileSuccess(false);
    try {
      if (firebaseUser && name !== firebaseUser.displayName) {
        await updateProfile(firebaseUser, { displayName: name });
      }
      await updateUser({
        name,
        phone: phone ? `+226${phone}` : undefined,
      });
      setProfileSuccess(true);
    } catch (e: any) {
      setProfileError(e.message ?? "Erreur lors de la mise à jour");
    } finally {
      setProfileLoading(false);
    }
  }

  // ── Change password ──
  async function handleChangePassword() {
    setNewPwError(null);
    setConfirmPwError(null);
    setPwError(null);
    setPwSuccess(false);

    const strengthErr = validatePassword(newPw);
    if (strengthErr) { setNewPwError(strengthErr); return; }
    if (newPw !== confirmPw) { setConfirmPwError("Les mots de passe ne correspondent pas"); return; }

    setPwLoading(true);
    try {
      if (!firebaseUser?.email) throw new Error("Utilisateur introuvable");
      const cred = EmailAuthProvider.credential(firebaseUser.email, currentPw);
      await reauthenticateWithCredential(firebaseUser, cred);
      await updatePassword(firebaseUser, newPw);
      setPwSuccess(true);
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
    } catch (e: any) {
      const code = e.code ?? "";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setPwError("Mot de passe actuel incorrect");
      } else {
        setPwError(e.message ?? "Erreur");
      }
    } finally {
      setPwLoading(false);
    }
  }

  // ── Password strength indicator ──
  function StrengthBar() {
    if (!newPw) return null;
    const checks = [
      newPw.length >= 8,
      /[A-Z]/.test(newPw),
      /[0-9]/.test(newPw),
      /[^A-Za-z0-9]/.test(newPw),
    ];
    const score = checks.filter(Boolean).length;
    const color = score <= 1 ? "#DC2626" : score === 2 ? "#F97316" : score === 3 ? "#EAB308" : "#16A34A";
    const label = score <= 1 ? "Très faible" : score === 2 ? "Faible" : score === 3 ? "Moyen" : "Fort";
    return (
      <View style={styles.strengthContainer}>
        <View style={styles.strengthBars}>
          {[0,1,2,3].map(i => (
            <View key={i} style={[styles.strengthBar, { backgroundColor: i < score ? color : colors.border }]} />
          ))}
        </View>
        <Text style={[styles.strengthLabel, { color }]}>{label}</Text>
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: colors.primary + "22" }]}>
          <Text style={[styles.avatarLetter, { color: colors.primary }]}>
            {(user.name ?? "?")[0].toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerName, { color: colors.foreground }]}>{user.name}</Text>
          <Text style={[styles.headerEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
        </View>
      </View>

      {/* ── Informations personnelles ── */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SectionTitle title="Informations personnelles" />
        <View style={styles.fieldGroup}>
          <Field
            label="Nom complet"
            icon="person-outline"
            value={name}
            onChangeText={t => { setName(t); setProfileError(null); setProfileSuccess(false); }}
            placeholder="Votre nom"
          />
          <Field
            label="Email"
            icon="mail-outline"
            value={email}
            onChangeText={() => {}}
            placeholder="votre@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <PhoneField
            value={phone}
            onChangeText={t => { setPhone(t); setPhoneError(null); setProfileError(null); setProfileSuccess(false); }}
            errorMsg={phoneError}
          />
        </View>

        {profileError && <AlertBox type="error" msg={profileError} />}
        {profileSuccess && <AlertBox type="success" msg="Profil mis à jour avec succès !" />}

        <Pressable
          style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 4 }]}
          onPress={handleSaveProfile}
          disabled={profileLoading}
        >
          {profileLoading
            ? <ActivityIndicator color={colors.primaryForeground} />
            : <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
                Enregistrer
              </Text>
          }
        </Pressable>
      </View>

      {/* ── Sécurité ── */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SectionTitle title="Sécurité" />
        <View style={styles.fieldGroup}>
          <Field
            label="Mot de passe actuel"
            icon="lock-closed-outline"
            value={currentPw}
            onChangeText={t => { setCurrentPw(t); setPwError(null); }}
            secureTextEntry
          />
          <View>
            <Field
              label="Nouveau mot de passe"
              icon="lock-open-outline"
              value={newPw}
              onChangeText={t => { setNewPw(t); setNewPwError(null); setPwError(null); setPwSuccess(false); }}
              secureTextEntry
              errorMsg={newPwError}
            />
            <StrengthBar />
          </View>
          <Field
            label="Confirmer le mot de passe"
            icon="lock-open-outline"
            value={confirmPw}
            onChangeText={t => { setConfirmPw(t); setConfirmPwError(null); }}
            secureTextEntry
            errorMsg={confirmPwError}
          />
        </View>

        <View style={[styles.rulesBox, { borderColor: colors.border, backgroundColor: colors.border + "40" }]}>
          <Text style={[styles.rulesTitle, { color: colors.mutedForeground }]}>Le mot de passe doit contenir :</Text>
          {[
            ["Au moins 8 caractères", newPw.length >= 8],
            ["Une majuscule (A-Z)", /[A-Z]/.test(newPw)],
            ["Un chiffre (0-9)", /[0-9]/.test(newPw)],
            ["Un caractère spécial (!@#$…)", /[^A-Za-z0-9]/.test(newPw)],
          ].map(([label, ok]) => (
            <View key={label as string} style={styles.ruleRow}>
              <Ionicons
                name={ok ? "checkmark-circle" : "ellipse-outline"}
                size={14}
                color={ok ? "#16A34A" : colors.mutedForeground}
              />
              <Text style={[styles.ruleText, { color: ok ? "#16A34A" : colors.mutedForeground }]}>
                {label as string}
              </Text>
            </View>
          ))}
        </View>

        {pwError && <AlertBox type="error" msg={pwError} />}
        {pwSuccess && <AlertBox type="success" msg="Mot de passe modifié avec succès !" />}

        <Pressable
          style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 4 }]}
          onPress={handleChangePassword}
          disabled={pwLoading || !currentPw || !newPw || !confirmPw}
        >
          {pwLoading
            ? <ActivityIndicator color={colors.primaryForeground} />
            : <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
                Modifier le mot de passe
              </Text>
          }
        </Pressable>
      </View>

      {/* ── Déconnexion ── */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {!showLogoutConfirm ? (
          <Pressable
            style={[styles.dangerBtn, { borderColor: "#FCA5A5" }]}
            onPress={() => setShowLogoutConfirm(true)}
          >
            <Ionicons name="log-out-outline" size={20} color="#DC2626" />
            <Text style={styles.dangerBtnText}>Se déconnecter</Text>
          </Pressable>
        ) : (
          <View style={[styles.confirmBox, { borderColor: "#FCA5A5", backgroundColor: "#FEF2F2" }]}>
            <Text style={[styles.confirmText, { color: colors.foreground }]}>
              Confirmer la déconnexion ?
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                style={[styles.confirmYes, { backgroundColor: "#DC2626" }]}
                onPress={async () => { await logout(); router.replace("/"); }}
              >
                <Text style={styles.confirmYesText}>Oui, déconnecter</Text>
              </Pressable>
              <Pressable
                style={[styles.confirmNo, { borderColor: colors.border }]}
                onPress={() => setShowLogoutConfirm(false)}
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

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, gap: 16 },
  guestContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 4, marginBottom: 4 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  avatarLetter: { fontSize: 24, fontFamily: "Inter_700Bold" },
  headerName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  headerEmail: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  card: { borderRadius: 16, borderWidth: 1.5, padding: 16, gap: 14 },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 2 },
  fieldGroup: { gap: 12 },
  field: { gap: 6 },
  fieldLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  fieldHint: { fontSize: 11, fontFamily: "Inter_400Regular" },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 14, borderWidth: 1.5,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0, margin: 0 },
  fieldError: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#DC2626" },
  phonePrefix: { flexDirection: "row", alignItems: "center", gap: 6 },
  flagEmoji: { fontSize: 20 },
  dialCode: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  phoneDivider: { width: 1.5, height: 20, marginRight: 4 },
  alertBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 10, borderWidth: 1,
  },
  alertErrorText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#DC2626" },
  alertSuccessText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#16A34A" },
  strengthContainer: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  strengthBars: { flexDirection: "row", gap: 4, flex: 1 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  rulesBox: { padding: 12, borderRadius: 10, borderWidth: 1, gap: 6 },
  rulesTitle: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 2 },
  ruleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  ruleText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  primaryBtn: {
    paddingVertical: 16, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  primaryBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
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
  outlineBtn: {
    paddingVertical: 15, borderRadius: 14,
    alignItems: "center", borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
