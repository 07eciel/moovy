import { Ionicons } from "@expo/vector-icons";
import { useLogin } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const passwordRef = useRef<TextInput>(null);

  const loginMutation = useLogin();

  async function handleLogin() {
    setErrorMsg(null);
    const emailTrim = email.trim();
    const passTrim = password.trim();

    if (!emailTrim) { setErrorMsg("Veuillez saisir votre email"); return; }
    if (!passTrim) { setErrorMsg("Veuillez saisir votre mot de passe"); return; }
    if (!emailTrim.includes("@")) { setErrorMsg("L'email saisi n'est pas valide"); return; }

    try {
      const result = await loginMutation.mutateAsync({
        data: { email: emailTrim, password: passTrim },
      });
      await login(result.token, {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        role: result.user.role as "user" | "admin",
      });
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? ((err as { response?: { data?: { error?: string } } }).response?.data?.error ??
            "Email ou mot de passe incorrect")
          : "Impossible de se connecter. Vérifiez votre connexion.";
      setErrorMsg(msg);
    }
  }

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <KeyboardAwareScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topInset + 20, paddingBottom: insets.bottom + 40 },
      ]}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")}>
        <Ionicons name="chevron-back" size={24} color={colors.foreground} />
      </Pressable>

      <View style={[styles.logoRow, { backgroundColor: colors.primary }]}>
        <Ionicons name="bus" size={32} color={colors.primaryForeground} />
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>Connexion</Text>
      <Text style={[styles.sub, { color: colors.mutedForeground }]}>
        Accédez à votre compte MOOVY
      </Text>

      {errorMsg && (
        <View style={[styles.errorBox, { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" }]}>
          <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}

      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>Email</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="mail-outline" size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={email}
              onChangeText={t => { setEmail(t); setErrorMsg(null); }}
              placeholder="votre@email.com"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              blurOnSubmit={false}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>Mot de passe</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.mutedForeground} />
            <TextInput
              ref={passwordRef}
              style={[styles.input, { color: colors.foreground }]}
              value={password}
              onChangeText={t => { setPassword(t); setErrorMsg(null); }}
              placeholder="••••••••"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={18}
                color={colors.mutedForeground}
              />
            </Pressable>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.loginBtn,
            { backgroundColor: loginMutation.isPending ? colors.mutedForeground : colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={handleLogin}
          disabled={loginMutation.isPending}
        >
          {loginMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={[styles.loginBtnText, { color: colors.primaryForeground }]}>
              Se connecter
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.registerLink}
          onPress={() => router.replace("/auth/register")}
        >
          <Text style={[styles.registerText, { color: colors.mutedForeground }]}>
            Pas de compte ?{" "}
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
              Créer un compte
            </Text>
          </Text>
        </Pressable>
      </View>

      <View style={[styles.hint, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="information-circle-outline" size={14} color={colors.mutedForeground} />
        <Text style={[styles.hintText, { color: colors.mutedForeground }]}>
          Compte admin de test : admin@moovy.bf · Admin@2026!
        </Text>
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, gap: 12 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  logoRow: {
    width: 64, height: 64, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
    alignSelf: "center", marginTop: 20, marginBottom: 8,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", textAlign: "center" },
  sub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 10, borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#DC2626" },
  form: { gap: 16, marginTop: 4 },
  field: { gap: 6 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium" },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 14, borderWidth: 1.5,
  },
  input: {
    flex: 1, fontSize: 15, fontFamily: "Inter_400Regular",
    padding: 0, margin: 0,
  },
  loginBtn: {
    paddingVertical: 16, borderRadius: 14,
    alignItems: "center", marginTop: 8,
  },
  loginBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  registerLink: { alignItems: "center" },
  registerText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  hint: {
    flexDirection: "row", alignItems: "center", gap: 6,
    padding: 10, borderRadius: 10, borderWidth: 1, marginTop: 8,
  },
  hintText: { fontSize: 11, fontFamily: "Inter_400Regular", flex: 1 },
});
