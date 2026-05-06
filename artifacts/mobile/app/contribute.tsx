import { Ionicons } from "@expo/vector-icons";
import { useCreateContribution, useGetLignes } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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

type ContribType = "correction" | "ajout" | "suppression";

const TYPES: { value: ContribType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "correction", label: "Correction", icon: "create-outline" },
  { value: "ajout", label: "Ajout", icon: "add-circle-outline" },
  { value: "suppression", label: "Suppression", icon: "remove-circle-outline" },
];

export default function ContributeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [type, setType] = useState<ContribType>("correction");
  const [content, setContent] = useState("");
  const [guestName, setGuestName] = useState("");

  const { data: lignes } = useGetLignes({});
  const createMutation = useCreateContribution();

  const userName = user?.name ?? guestName;

  async function handleSubmit() {
    if (!content.trim()) {
      Alert.alert("Erreur", "Veuillez décrire votre contribution");
      return;
    }
    if (!userName.trim()) {
      Alert.alert("Erreur", "Veuillez saisir votre nom");
      return;
    }

    try {
      await createMutation.mutateAsync({
        data: {
          type,
          content: content.trim(),
          userName: userName.trim(),
          ligneId: null,
        },
      });
      Alert.alert(
        "Merci !",
        "Votre contribution a été soumise et sera examinée par l'équipe MOOVY.",
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch {
      Alert.alert("Erreur", "Impossible d'envoyer la contribution. Réessayez.");
    }
  }

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <KeyboardAwareScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topInset + 16, paddingBottom: insets.bottom + 40 },
      ]}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Contribuer</Text>
      </View>

      <View style={[styles.infoCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="people-outline" size={20} color={colors.primary} />
        <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
          Aidez-nous à améliorer les données SOTRACO. Vos corrections sont précieuses !
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Type de contribution</Text>
        <View style={styles.typeRow}>
          {TYPES.map(t => (
            <Pressable
              key={t.value}
              style={[
                styles.typeBtn,
                {
                  backgroundColor: type === t.value ? colors.primary : colors.card,
                  borderColor: type === t.value ? colors.primary : colors.border,
                  flex: 1,
                },
              ]}
              onPress={() => setType(t.value)}
            >
              <Ionicons
                name={t.icon}
                size={16}
                color={type === t.value ? colors.primaryForeground : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.typeText,
                  { color: type === t.value ? colors.primaryForeground : colors.mutedForeground },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {!user && (
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.foreground }]}>Votre nom</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="person-outline" size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={guestName}
              onChangeText={setGuestName}
              placeholder="Votre nom"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="words"
            />
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Description</Text>
        <TextInput
          style={[
            styles.textarea,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground },
          ]}
          value={content}
          onChangeText={setContent}
          placeholder="Décrivez ce qui doit être corrigé, ajouté ou supprimé. Soyez précis (numéro de ligne, nom de l'arrêt, etc.)"
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.submitBtn,
          { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={handleSubmit}
        disabled={createMutation.isPending}
      >
        {createMutation.isPending ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <>
            <Ionicons name="send-outline" size={18} color={colors.primaryForeground} />
            <Text style={[styles.submitText, { color: colors.primaryForeground }]}>
              Envoyer la contribution
            </Text>
          </>
        )}
      </Pressable>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 20 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  infoCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 10,
    padding: 14, borderRadius: 12, borderWidth: 1,
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  section: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  typeRow: { flexDirection: "row", gap: 8 },
  typeBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5,
  },
  typeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0, margin: 0 },
  textarea: {
    padding: 14, borderRadius: 14, borderWidth: 1.5,
    fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 120,
  },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 16, borderRadius: 14,
  },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
