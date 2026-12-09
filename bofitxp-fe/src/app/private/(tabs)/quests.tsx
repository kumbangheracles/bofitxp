import {
  fontSize,
  fontWeight,
  Fonts,
  radius,
  spacing,
} from "@/constants/theme";
import QuestCard from "@/components/QuestCard";
import Loader from "@/components/ui/loaders";
import { useAppTheme } from "@/hooks/use-app-theme";
import useGenerateUserQuest from "@/hooks/use-generate-user-quests";
import useUserQuests from "@/hooks/use-user-quests";
import { useTranslation } from "@/hooks/use-translation";
import {
  QuestCategory,
  QuestCategoryType,
  QuestsProperties,
} from "@/types/quests.type";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ComponentProps } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Tetap di-export: mungkin masih di-import komponen lain
export interface QuestCategoryTab {
  id: number;
  key: string;
  title: string;
  iconName: ComponentProps<typeof MaterialCommunityIcons>["name"];
}

const QuestsPage = () => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const router = useRouter();

  const params = useLocalSearchParams<{ tab?: string }>();
  const activeTab: QuestCategoryType =
    params.tab === QuestCategory.WEEKLY
      ? QuestCategory.WEEKLY
      : params.tab === QuestCategory.SPECIAL
        ? QuestCategory.SPECIAL
        : QuestCategory.DAILY;

  const tabs = [
    { key: QuestCategory.DAILY, title: t("quests.daily") },
    { key: QuestCategory.WEEKLY, title: t("quests.weekly") },
    { key: QuestCategory.SPECIAL, title: t("quests.special") },
  ];

  const { handleGenerateUserQuests, isLoading: loadingGenerate } =
    useGenerateUserQuest();

  const {
    data: listQuests,
    isPending,
    isFetched,
    refetch,
  } = useUserQuests({ questCategory: activeTab });

  const total = listQuests?.length ?? 0;
  const done =
    listQuests?.filter((q: QuestsProperties) => q.is_finished).length ?? 0;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingTop: 50,
        paddingBottom: spacing.xl,
        paddingHorizontal: spacing.md,
      }}
    >
      {/* Header */}
      <View>
        <Text
          style={{
            color: theme.text,
            fontSize: fontSize.xl,
            fontWeight: fontWeight.semibold,
          }}
        >
          {t("quests.hub")}
        </Text>
        <Text style={{ color: theme.textHint, fontSize: fontSize.sm }}>
          {t("quests.dailyChallenges")}
        </Text>
      </View>

      {/* Tabs */}
      <View
        style={{
          flexDirection: "row",
          marginTop: spacing.lg,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderColor: theme.border,
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => router.setParams({ tab: tab.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={{
                flex: 1,
                alignItems: "center",
                paddingVertical: spacing.sm + 2,
                marginBottom: -StyleSheet.hairlineWidth,
                borderBottomWidth: 2,
                borderColor: isActive ? theme.text : "transparent",
              }}
            >
              <Text
                style={{
                  fontSize: fontSize.md,
                  fontWeight: isActive
                    ? fontWeight.semibold
                    : fontWeight.regular,
                  color: isActive ? theme.text : theme.textHint,
                }}
              >
                {tab.title}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Generate */}
      <View style={{ marginTop: spacing.lg }}>
        <Pressable
          disabled={loadingGenerate}
          onPress={async () => {
            const success = await handleGenerateUserQuests(activeTab);
            if (success) refetch();
          }}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.sm,
            height: 48,
            borderRadius: radius.md,
            backgroundColor: theme.text,
            opacity: pressed || loadingGenerate ? 0.7 : 1,
          })}
        >
          {loadingGenerate ? (
            <ActivityIndicator size="small" color={theme.textInverse} />
          ) : (
            <MaterialCommunityIcons
              name="star-outline"
              size={16}
              color={theme.textInverse}
            />
          )}
          <Text
            style={{
              color: theme.textInverse,
              fontSize: fontSize.md,
              fontWeight: fontWeight.semibold,
            }}
          >
            {t("quests.generateAi")}
          </Text>
        </Pressable>
        <Text
          style={{
            marginTop: spacing.xs + 2,
            textAlign: "center",
            fontSize: fontSize.xs,
            color: theme.textHint,
          }}
        >
          {t("quests.generateHint")}
        </Text>
      </View>

      {/* List header */}
      {total > 0 ? (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "flex-end",
            marginTop: spacing.lg,
          }}
        >
          <Text
            style={{
              fontFamily: Fonts.mono,
              fontSize: fontSize.sm,
              fontVariant: ["tabular-nums"],
              color: theme.textHint,
            }}
          >
            {done}/{total}
          </Text>
        </View>
      ) : null}

      {/* Loading */}
      {isPending && (
        <View style={{ paddingVertical: spacing.xl, alignItems: "center" }}>
          <Loader />
        </View>
      )}

      {/* Empty */}
      {isFetched && !isPending && total === 0 && (
        <Text
          style={{
            paddingVertical: spacing.xl,
            textAlign: "center",
            fontSize: fontSize.sm,
            color: theme.textHint,
          }}
        >
          {t("quests.empty")}
        </Text>
      )}

      {/* List */}
      <View>
        {listQuests?.map((item: QuestsProperties, index: number) => (
          <QuestCard key={item.id} item={item} index={index} />
        ))}
      </View>
    </ScrollView>
  );
};

export default QuestsPage;
