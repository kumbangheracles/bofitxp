import { useEffect, useRef } from "react";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { View } from "react-native";
import { withDelay } from "react-native-reanimated";
import { FireAura, type Wind } from "./fire-aura";

const FLAME_PATH =
  "M10 0 C11 8 19 14 19 26 C19 34 15 40 10 40 C5 40 1 34 1 26 C1 20 4 17 6 13 C6 17 8 18 9 17 C8 11 9 5 10 0 Z";
const ARCS = [-88, -62, -38, -14, 14, 38, 62, 88, -26, 0, 26];
type FireColors = { outer: string; inner: string; glow: string };
const DEFAULT_FIRE: FireColors = {
  outer: "#8B5CF6",
  inner: "#A78BFA",
  glow: "#A78BFA",
};

// function FireAura({
//   size,
//   colors,
//   reduceMotion,
// }: {
//   size: number;
//   colors: FireColors;
//   reduceMotion: boolean;
// }) {
//   const glow = useSharedValue(0.3);
//   useEffect(() => {
//     if (reduceMotion) {
//       glow.value = 0.3;
//       return;
//     }
//     glow.value = withRepeat(
//       withTiming(0.5, { duration: 600, easing: Easing.inOut(Easing.quad) }),
//       -1,
//       true,
//     );
//     return () => cancelAnimation(glow);
//   }, [glow, reduceMotion]);
//   const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

//   return (
//     <View
//       pointerEvents="none"
//       style={{ position: "absolute", width: size, height: size }}
//     >
//       <Animated.View
//         style={[
//           {
//             position: "absolute",
//             left: -size * 0.1,
//             top: -size * 0.1,
//             width: size * 1.2,
//             height: size * 1.2,
//             borderRadius: size,
//             backgroundColor: colors.glow,
//           },
//           glowStyle,
//         ]}
//       />
//       {ARCS.map((a, i) => (
//         <Flame
//           key={a}
//           angle={a}
//           index={i}
//           size={size}
//           colors={colors}
//           reduceMotion={reduceMotion}
//         />
//       ))}
//       {[0, 1, 2].map((i) => (
//         <Ember
//           key={i}
//           index={i}
//           size={size}
//           color={colors.inner}
//           reduceMotion={reduceMotion}
//         />
//       ))}
//     </View>
//   );
// }

export type Mood =
  | "idle"
  | "happy"
  | "excited"
  | "worried"
  | "sleepy"
  | "cheer";

type Props = {
  mood: Mood;
  size?: number;
  color: string;
  bg: string;
  accessibilityLabel?: string;
  fire?: boolean;
  fireColors?: Partial<FireColors>;
  wind?: Wind;
};

const FACE: Record<Mood, { eyeHeight: number; tilt: number; mouth: string }> = {
  idle: { eyeHeight: 13, tilt: 0, mouth: "M38 67 Q50 71 62 67" },
  happy: { eyeHeight: 10, tilt: 0, mouth: "M36 63 Q50 78 64 63" },
  excited: { eyeHeight: 17, tilt: 0, mouth: "M34 60 Q50 84 66 60 Z" },
  worried: { eyeHeight: 13, tilt: 10, mouth: "M38 72 Q50 62 62 72" },
  sleepy: { eyeHeight: 4, tilt: 0, mouth: "M42 69 L58 69" },
  cheer: { eyeHeight: 9, tilt: -8, mouth: "M32 60 Q50 88 68 60 Z" },
};

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export function RobotFace({
  mood,
  size = 40,
  color,
  bg,
  accessibilityLabel,
  fire = true,
  fireColors = DEFAULT_FIRE,
  wind,
}: Props) {
  const systemReduceMotion = useReducedMotion();
  const reduceMotion = systemReduceMotion;
  const config = FACE[mood];
  const eyeHeight = useSharedValue(config.eyeHeight);
  const blink = useSharedValue(1);
  const breath = useSharedValue(1);
  const float = useSharedValue(0);
  const jump = useSharedValue(0);
  const blinkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    eyeHeight.value = reduceMotion
      ? config.eyeHeight
      : withTiming(config.eyeHeight, { duration: 220 });
    return () => cancelAnimation(eyeHeight);
  }, [config.eyeHeight, eyeHeight, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      breath.value = 1;
      float.value = 0;
      jump.value = 0;
      return;
    }

    breath.value = withRepeat(
      withTiming(1.035, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    float.value = withRepeat(
      withTiming(1.5, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );

    if (mood === "excited" || mood === "cheer") {
      jump.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 180, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 320 }),
        ),
        -1,
      );
    } else {
      jump.value = 0;
    }

    return () => {
      cancelAnimation(breath);
      cancelAnimation(float);
      cancelAnimation(jump);
    };
  }, [breath, float, jump, mood, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      blink.value = 1;
      return;
    }

    const scheduleBlink = () => {
      blinkTimer.current = setTimeout(
        () => {
          blink.value = withSequence(
            withTiming(0.12, { duration: 80 }),
            withTiming(1, { duration: 110 }),
          );
          scheduleBlink();
        },
        3000 + Math.random() * 2000,
      );
    };

    scheduleBlink();
    return () => {
      if (blinkTimer.current) clearTimeout(blinkTimer.current);
      blinkTimer.current = null;
      cancelAnimation(blink);
    };
  }, [blink, reduceMotion]);

  const leftEye = useAnimatedProps(() => {
    const height = Math.max(2, eyeHeight.value * blink.value);
    return { height, y: 40 - height / 2 };
  });
  const rightEye = useAnimatedProps(() => {
    const height = Math.max(2, eyeHeight.value * blink.value);
    return { height, y: 40 - height / 2 };
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: breath.value },
      { translateY: float.value + jump.value },
      { rotate: `${config.tilt}deg` },
    ],
  }));

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? mood}
      style={[{ width: size, height: size }, animatedStyle]}
    >
      {fire ? (
        <FireAura
          size={size}
          reduceMotion={reduceMotion}
          color={fireColors.outer ?? DEFAULT_FIRE.outer}
          wind={wind}
        />
      ) : null}
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx="50" cy="8" r="5" fill={color} />
        <Rect x="48" y="10" width="4" height="8" fill={color} />
        <Rect x="8" y="17" width="84" height="70" rx="22" fill={bg} />
        <Rect
          x="14"
          y="23"
          width="72"
          height="58"
          rx="18"
          fill={color}
          opacity={0.12}
        />
        <AnimatedRect
          x="28"
          width="13"
          rx="6"
          fill={color}
          animatedProps={leftEye}
        />
        <AnimatedRect
          x="59"
          width="13"
          rx="6"
          fill={color}
          animatedProps={rightEye}
        />
        <Path
          d={config.mouth}
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          fill={mood === "excited" || mood === "cheer" ? color : "none"}
        />
      </Svg>
    </Animated.View>
  );
}

export default RobotFace;
