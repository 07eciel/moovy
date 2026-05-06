import { Ionicons } from "@expo/vector-icons";
import { useCreateLigne, useGetCities, getGetLignesQueryKey } from "@workspace/api-client-react";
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
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

export default function CreateLigneScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [numero, setNumero] = useState("");
  const [nom, setNom] = useState("");
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [arretsText, setArretsText] = useState("");
  const [horairesText, setHorairesText] = useState(
    "05:00\n06:00\n07:00\n08:00\n09:00\n10:00\n11:00\n12:00\n13:00\n14:00\n15:00\n16:00\n17:00\n18:00\n19:00\n20:00\n21:00\n22:00"
  );

  const { data: cities } = useGetCities();
  const createMutation = useCreateLigne();

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  async function handleCreate() {
    if (!numero.trim() || !nom.trim() || !selectedCityId) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs obligatoires");
      return;
    }

    const arrets = arretsText.split("\n").map(s => s.trim()).filter(Boolean);
    if (arrets.length < 2) {
      Alert.alert("Erreur", "Veuillez saisir au moins 2 arrêts");
      return;
    }

    const horaires = horairesText.split("\n").map(s => s.trim()).filter(Boolean);

    try {
      await createMutation.mutateAsync({
        data: { numero: numero.trim(), nom: nom.trim(), cityId: selectedCityId, arrets, horaires, variante: null },
      });
      queryClient.invalidateQueries({ queryKey: getGetLignesQueryKey() });
      Alert.alert("Succès", "Ligne créée avec succès", [{ text: "OK", onPress: () => router.back() }]);
    } catch {
      Alert.alert("Erreur", "Impossible de créer la ligne");
    }
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topInset + 16, paddingBottom: insets.bottom + 40 },
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.topRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Nouvelle ligne</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Numéro *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
          value={numero}
          onChangeText={setNumero}
          placeholder="Ex: 1, 2B, Intercommunale"
          placeholderTextColor={colors.mutedForeground}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Nom *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
          value={nom}
          onChangeText={setNom}
          placeholder="Ex: Terminus A - Terminus B"
          placeholderTextColor={colors.mutedForeground}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Ville *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(cities ?? []).map(city => (
            <Pressable
              key={city.id}
              style={[
                styles.cityChip,
                {
                  backgroundColor: selectedCityId === city.id ? colors.primary : colors.muted,
                  borderColor: selectedCityId === city.id ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setSelectedCityId(city.id)}
            >
              <Text
                style={[
                  styles.cityChipText,
                  { color: selectedCityId === city.id ? colors.primaryForeground : colors.mutedForeground },
                ]}
              >
                {city.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Arrêts * (un par ligne)</Text>
        <TextInput
          style={[
            styles.textarea,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground },
          ]}
          value={arretsText}
          onChangeText={setArretsText}
          placeholder={"Arrêt 1\nArrêt 2\nArrêt 3..."}
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={8}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.foreground }]}>Horaires (un par ligne)</Text>
        <TextInput
          style={[
            styles.textarea,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground },
          ]}
          value={horairesText}
          onChangeText={setHorairesText}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.createBtn,
          { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={handleCreate}
        disabled={createMutation.isPending}
      >
        {createMutation.isPending ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <>
            <Ionicons name="add-circle-outline" size={18} color={colors.primaryForeground} />
            <Text style={[styles.createText, { color: colors.primaryForeground }]}>
              Créer la ligne
            </Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 18 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  section: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  input: {
    paddingHorizontal: 14, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5,
    fontSize: 14, fontFamily: "Inter_400Regular",
  },
  cityChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5,
  },
  cityChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  textarea: {
    padding: 14, borderRadius: 14, borderWidth: 1.5,
    fontSize: 13, fontFamily: "Inter_400Regular", minHeight: 140,
  },
  createBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 16, borderRadius: 14,
  },
  createText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
