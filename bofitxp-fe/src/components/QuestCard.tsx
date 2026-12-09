import {
  fontSize,
  fontWeight,
  Fonts,
  palette,
  radius,
  spacing,
} from "@/constants/theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect } from "react";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useAppTheme } from "@/hooks/use-app-theme";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFadeInLeft } from "@/hooks/use-fadein-left";
import { QuestsProperties } from "@/types/quests.type";
import useFinishedQuest from "@/hooks/use-finished-quest";

interface QuestCardProps {
  item: QuestsProperties;
  index?: number;
  trigger?: string | number | boolean;
  showToast?: () => void;
  refetch?: () => void;
}

const CHECK_SIZE = 24;

const DIFFICULTY_LEVEL: Record<string, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

const BAR_HEIGHTS = [5, 8, 11] as const;

const QuestCard = ({ item, index = 0, trigger }: QuestCardProps) => {
  const theme = useAppTheme();
  const progress = useSharedValue(0);

  const {
    loading: loadingFinished,
    handleFinishedQuest,
    checked,
    setChecked,
  } = useFinishedQuest();
  const { fadeInLeftStyle } = useFadeInLeft(trigger, index);

  useEffect(() => {
    progress.value = withTiming(checked ? 1 : 0, { duration: 150 });
  }, [checked]);

  useEffect(() => {
    setChecked(!!item?.is_finished);
  }, [item?.is_finished]);

  const ringStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.textHint, theme.xpProgress],
    ),
  }));

  const fillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.6 + progress.value * 0.4 }],
  }));

  const quest = item?.quest;
  const difficulty = String(quest?.difficulty ?? "").toLowerCase();
  const level = DIFFICULTY_LEVEL[difficulty] ?? 0;
  const difficultyColor = level === 3 ? theme.danger : theme.textSecondary;

  return (
    <Animated.View style={fadeInLeftStyle}>
      <Pressable
        onPress={() =>
          handleFinishedQuest(item?.id, item?.questId, quest?.xp_reward)
        }
        disabled={loadingFinished || checked}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, busy: loadingFinished }}
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            minHeight: 56,
            paddingVertical: spacing.sm + 2,
          },
          index > 0 && {
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: theme.border,
          },
        ]}
      >
        {/* Check */}
        <Animated.View
          style={[
            {
              width: CHECK_SIZE,
              height: CHECK_SIZE,
              borderRadius: radius.full,
              borderWidth: 1.5,
              alignItems: "center",
              justifyContent: "center",
            },
            ringStyle,
          ]}
        >
          <Animated.View
            style={[
              {
                ...StyleSheet.absoluteFill,
                borderRadius: radius.full,
                backgroundColor: theme.xpProgress,
                alignItems: "center",
                justifyContent: "center",
              },
              fillStyle,
            ]}
          >
            <MaterialCommunityIcons
              name="check"
              size={16}
              color={palette.textInverse}
            />
          </Animated.View>
          {loadingFinished ? (
            <ActivityIndicator size="small" color={theme.textHint} />
          ) : null}
        </Animated.View>

        {/* Title + meta */}
        <View style={{ flex: 1, opacity: loadingFinished ? 0.5 : 1 }}>
          <Text
            numberOfLines={2}
            style={{
              fontSize: fontSize.md,
              fontWeight: fontWeight.medium,
              color: checked ? theme.textHint : theme.text,
              textDecorationLine: checked ? "line-through" : "none",
            }}
          >
            {quest?.title}
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              marginTop: spacing.xs,
            }}
          >
            {quest?.quest_type ? (
              <Text style={{ fontSize: fontSize.xs, color: theme.textHint }}>
                {quest.quest_type}
              </Text>
            ) : null}

            {difficulty ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingVertical: 2,
                  paddingHorizontal: spacing.sm - 2,
                  borderRadius: radius.full,
                  borderWidth: 1,
                  borderColor: theme.border,
                  opacity: checked ? 0.5 : 1,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-end",
                    gap: 2,
                    height: BAR_HEIGHTS[2],
                  }}
                >
                  {BAR_HEIGHTS.map((height, i) => (
                    <View
                      key={height}
                      style={{
                        width: 3,
                        height,
                        borderRadius: 1,
                        backgroundColor:
                          i < level ? difficultyColor : theme.border,
                      }}
                    />
                  ))}
                </View>
                <Text style={{ fontSize: fontSize.xs, color: difficultyColor }}>
                  {difficulty}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* XP */}
        <Text
          style={{
            fontFamily: Fonts.mono,
            fontSize: fontSize.sm,
            fontVariant: ["tabular-nums"],
            color: checked ? theme.textHint : theme.textSecondary,
          }}
        >
          +{quest?.xp_reward} XP
        </Text>
      </Pressable>
    </Animated.View>
  );
};

export default QuestCard;
