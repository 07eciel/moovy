import { Ionicons } from "@expo/vector-icons";
import {
  useCreateContribution,
  useGetContributions,
  useLikeContribution,
  useUnlikeContribution,
} from "@workspace/api-client-react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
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

type ContribType = "correction" | "ajout" | "suppression";

const TYPES: { value: ContribType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "correction", label: "Correction", icon: "create-outline" },
  { value: "ajout", label: "Ajout", icon: "add-circle-outline" },
  { value: "suppression", label: "Suppression", icon: "remove-circle-outline" },
];

const STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  pending:  { bg: "#FEF9C3", text: "#CA8A04", label: "En attente" },
  approved: { bg: "#DCFCE7", text: "#16A34A", label: "Approuvée" },
  rejected: { bg: "#FEE2E2", text: "#DC2626", label: "Rejetée" },
};
const TYPE_LABELS: Record<string, string> = {
  correction: "Correction",
  ajout: "Ajout",
  suppression: "Suppression",
};

function useDeviceId() {
  const [deviceId, setDeviceId] = useState<string>("");
  useEffect(() => {
    (async () => {
      let id = await AsyncStorage.getItem("@moovy:deviceId");
      if (!id) {
        id = `device_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        await AsyncStorage.setItem("@moovy:deviceId", id);
      }
      setDeviceId(id);
    })();
  }, []);
  return deviceId;
}

function ContributionCard({
  contribution,
  deviceId,
}: {
  contribution: {
    id: number;
    type: string;
    content: string;
    status: string;
    userName: string;
    likesCount: number;
    userHasLiked: boolean;
    createdAt: string;
  };
  deviceId: string;
}) {
  const colors = useColors();
  const likeMutation = useLikeContribution();
  const unlikeMutation = useUnlikeContribution();
  const [liked, setLiked] = useState(contribution.userHasLiked);
  const [likesCount, setLikesCount] = useState(contribution.likesCount);

  const statusStyle = STATUS_COLORS[contribution.status] ?? STATUS_COLORS.pending;
  const date = new Date(contribution.createdAt).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  async function handleLike() {
    if (!deviceId) return;
    if (liked) {
      setLiked(false);
      setLikesCount(n => Math.max(0, n - 1));
      try {
        const res = await unlikeMutation.mutateAsync({ id: contribution.id, data: { userIdentifier: deviceId } });
        setLikesCount(res.likesCount);
        setLiked(res.userHasLiked);
      } catch {
        setLiked(true);
        setLikesCount(n => n + 1);
      }
    } else {
      setLiked(true);
      setLikesCount(n => n + 1);
      try {
        const res = await likeMutation.mutateAsync({ id: contribution.id, data: { userIdentifier: deviceId } });
        setLikesCount(res.likesCount);
        setLiked(res.userHasLiked);
      } catch {
        setLiked(false);
        setLikesCount(n => Math.max(0, n - 1));
      }
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={styles.cardMeta}>
          <View style={[styles.typePill, { backgroundColor: colors.muted }]}>
            <Text style={[styles.typeText, { color: colors.mutedForeground }]}>
              {TYPE_LABELS[contribution.type] ?? contribution.type}
            </Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {statusStyle.label}
            </Text>
          </View>
        </View>
        <Pressable
          style={[styles.likeBtn, liked && { backgroundColor: "#FEF9C3" }]}
          onPress={handleLike}
          hitSlop={6}
        >
          <Ionicons
            name={liked ? "heart" : "heart-outline"}
            size={16}
            color={liked ? "#EF4444" : colors.mutedForeground}
          />
          <Text style={[styles.likeCount, { color: liked ? "#EF4444" : colors.mutedForeground }]}>
            {likesCount}
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.cardContent, { color: colors.foreground }]}>{contribution.content}</Text>

      <View style={styles.cardFooter}>
        <View style={styles.cardAuthor}>
          <Ionicons name="person-circle-outline" size={14} color={colors.mutedForeground} />
          <Text style={[styles.cardAuthorText, { color: colors.mutedForeground }]}>
            {contribution.userName}
          </Text>
        </View>
        <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>{date}</Text>
      </View>
    </View>
  );
}

function CommunityFeed({ deviceId }: { deviceId: string }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const { data: contributions, refetch, isLoading } = useGetContributions(
    deviceId ? { userIdentifier: deviceId } : undefined,
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (isLoading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!contributions?.length) {
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="chatbubbles-outline" size={48} color={colors.mutedForeground} />
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Aucune contribution</Text>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Soyez le premier à signaler une erreur ou un manque dans les données SOTRACO
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.feedContent, { paddingBottom: insets.bottom + 110 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <View style={[styles.feedBanner, { backgroundColor: "#FEF9C3", borderColor: "#FDE047" }]}>
        <Ionicons name="thumbs-up-outline" size={16} color="#CA8A04" />
        <Text style={styles.feedBannerText}>
          Likez les contributions pour aider l'équipe à prioriser les corrections les plus urgentes
        </Text>
      </View>
      {contributions.map(c => (
        <ContributionCard key={c.id} contribution={c} deviceId={deviceId} />
      ))}
    </ScrollView>
  );
}

function SubmitForm({
  deviceId,
  bottomPad,
  onSuccess,
}: {
  deviceId: string;
  bottomPad: number;
  onSuccess: () => void;
}) {
  const colors = useColors();
  const { user } = useAuth();
  const router = useRouter();

  const [type, setType] = useState<ContribType>("correction");
  const [content, setContent] = useState("");
  const [guestName, setGuestName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const createMutation = useCreateContribution();
  const userName = user?.name ?? guestName;

  async function handleSubmit() {
    setErrorMsg(null);
    if (!content.trim()) {
      setErrorMsg("Veuillez décrire votre contribution");
      return;
    }
    if (!userName.trim()) {
      setErrorMsg("Veuillez saisir votre nom");
      return;
    }
    try {
      await createMutation.mutateAsync({
        data: { type, content: content.trim(), userName: userName.trim(), ligneId: null },
      });
      setSubmitted(true);
      setContent("");
      setGuestName("");
    } catch {
      setErrorMsg("Impossible d'envoyer la contribution. Réessayez.");
    }
  }

  if (submitted) {
    return (
      <View style={[styles.successWrap, { paddingBottom: bottomPad }]}>
        <View style={[styles.successIcon, { backgroundColor: "#DCFCE7" }]}>
          <Ionicons name="checkmark-circle" size={52} color="#16A34A" />
        </View>
        <Text style={[styles.successTitle, { color: colors.foreground }]}>
          Merci pour votre contribution !
        </Text>
        <Text style={[styles.successText, { color: colors.mutedForeground }]}>
          Elle sera examinée par l'équipe MOOVY et visible dans la communauté.
        </Text>
        <Pressable
          style={[styles.submitBtn, { backgroundColor: colors.primary }]}
          onPress={() => setSubmitted(false)}
        >
          <Text style={[styles.submitBtnText, { color: colors.primaryForeground }]}>
            Soumettre une autre
          </Text>
        </Pressable>
        <Pressable
          style={[styles.outlineBtn, { borderColor: colors.border }]}
          onPress={onSuccess}
        >
          <Text style={[styles.outlineBtnText, { color: colors.foreground }]}>
            Voir la communauté
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.submitContent, { paddingBottom: bottomPad }]}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {errorMsg && (
        <View style={[styles.errorBox, { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" }]}>
          <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}

      <View style={[styles.whyCard, { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }]}>
        <View style={styles.whyHeader}>
          <Ionicons name="information-circle" size={18} color="#2563EB" />
          <Text style={styles.whyTitle}>Pourquoi contribuer ?</Text>
        </View>
        <Text style={styles.whyText}>
          Les données SOTRACO disponibles en ligne ne sont pas toujours à jour — arrêts manquants, noms incorrects, itinéraires qui ont changé. Votre signalement aide toute la communauté à avoir des infos fiables.
        </Text>
      </View>

      <View style={styles.formSection}>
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
              <Text style={[styles.typeText, { color: type === t.value ? colors.primaryForeground : colors.mutedForeground }]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {!user && (
        <View style={styles.formSection}>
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

      {!user && (
        <Pressable
          style={[styles.loginPrompt, { backgroundColor: colors.muted, borderColor: colors.border }]}
          onPress={() => router.push("/auth/login")}
        >
          <Ionicons name="person-circle-outline" size={16} color={colors.primary} />
          <Text style={[styles.loginPromptText, { color: colors.foreground }]}>
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Connectez-vous</Text>
            {" "}pour contribuer avec votre compte
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
        </Pressable>
      )}

      {user && (
        <View style={[styles.loggedInBadge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Ionicons name="person-circle-outline" size={16} color={colors.primary} />
          <Text style={[styles.loggedInText, { color: colors.foreground }]}>
            Connecté en tant que{" "}
            <Text style={{ fontFamily: "Inter_600SemiBold" }}>{user.name}</Text>
          </Text>
        </View>
      )}

      <View style={styles.formSection}>
        <Text style={[styles.label, { color: colors.foreground }]}>Description</Text>
        <TextInput
          style={[styles.textarea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
          value={content}
          onChangeText={t => { setContent(t); setErrorMsg(null); }}
          placeholder="Décrivez précisément ce qui est incorrect ou manquant : numéro de ligne, nom de l'arrêt, horaire, itinéraire..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />
        <Text style={[styles.charCount, { color: colors.mutedForeground }]}>
          {content.length} caractères
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.submitBtn,
          { backgroundColor: createMutation.isPending ? colors.mutedForeground : colors.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={handleSubmit}
        disabled={createMutation.isPending}
      >
        {createMutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="send-outline" size={18} color={colors.primaryForeground} />
            <Text style={[styles.submitBtnText, { color: colors.primaryForeground }]}>
              Envoyer
            </Text>
          </>
        )}
      </Pressable>
    </KeyboardAwareScrollView>
  );
}

export default function ContributionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const deviceId = useDeviceId();

  const [activeTab, setActiveTab] = useState<"submit" | "community">("submit");

  const topInset = Platform.OS === "web" ? 20 : insets.top;
  const bottomPad = (Platform.OS === "web" ? 34 : insets.bottom) + 100;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.topHeader, { paddingTop: topInset + 16 }]}>
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>Contributions</Text>
      </View>

      <View style={[styles.tabBar, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        {([
          { key: "submit", label: "Contribuer", icon: "pencil-outline" },
          { key: "community", label: "Communauté", icon: "people-outline" },
        ] as const).map(tab => (
          <Pressable
            key={tab.key}
            style={[
              styles.tabBtn,
              activeTab === tab.key && {
                backgroundColor: colors.background,
                shadowColor: "#000",
                shadowOpacity: 0.08,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              },
            ]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Ionicons
              name={tab.icon}
              size={15}
              color={activeTab === tab.key ? colors.primary : colors.mutedForeground}
            />
            <Text style={[
              styles.tabLabel,
              {
                color: activeTab === tab.key ? colors.primary : colors.mutedForeground,
                fontFamily: activeTab === tab.key ? "Inter_600SemiBold" : "Inter_400Regular",
              },
            ]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "submit" ? (
        <SubmitForm
          deviceId={deviceId}
          bottomPad={bottomPad}
          onSuccess={() => setActiveTab("community")}
        />
      ) : (
        <CommunityFeed deviceId={deviceId} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topHeader: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  screenTitle: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  tabBar: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
  },
  tabBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 10, borderRadius: 10,
  },
  tabLabel: { fontSize: 13 },
  submitContent: { paddingHorizontal: 16, gap: 16 },
  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 10, borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#DC2626" },
  whyCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  whyHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  whyTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#2563EB" },
  whyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#1D4ED8", lineHeight: 20 },
  formSection: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  typeRow: { flexDirection: "row", gap: 8 },
  typeBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5,
  },
  typeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0, margin: 0 },
  loginPrompt: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 12, borderWidth: 1,
  },
  loginPromptText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  loggedInBadge: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 10, borderRadius: 10, borderWidth: 1,
  },
  loggedInText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  textarea: {
    padding: 14, borderRadius: 14, borderWidth: 1.5,
    fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 130,
  },
  charCount: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "right" },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 16, borderRadius: 14,
  },
  submitBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  outlineBtn: {
    paddingVertical: 14, borderRadius: 14, alignItems: "center", borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  successWrap: { flex: 1, alignItems: "center", gap: 16, paddingTop: 40, paddingHorizontal: 24 },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  successText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  feedContent: { paddingHorizontal: 16, gap: 12, paddingTop: 4 },
  feedBanner: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    padding: 12, borderRadius: 12, borderWidth: 1,
  },
  feedBannerText: {
    flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: "#92400E", lineHeight: 18,
  },
  card: { borderRadius: 16, borderWidth: 1.5, padding: 14, gap: 10 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardMeta: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  typePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  likeBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
    backgroundColor: "transparent",
  },
  likeCount: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  cardContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  cardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardAuthor: { flexDirection: "row", alignItems: "center", gap: 4 },
  cardAuthorText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32, paddingTop: 60 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
});
