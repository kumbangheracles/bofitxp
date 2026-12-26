import { useEffect, useMemo, useRef } from "react";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import { palette } from "@/constants/theme";
import { FireAura, type Wind } from "./fire-aura";

export type Mood =
  | "idle"
  | "happy"
  | "excited"
  | "worried"
  | "sleepy"
  | "cheer";

type FireColors = { outer: string; inner: string; glow: string };
const DEFAULT_FIRE: FireColors = {
  outer: palette.violetHover,
  inner: palette.violetLabel,
  glow: palette.violetLabel,
};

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

/* ───────────── Parameter wajah (di-morph sebagai satu vektor) ───────────── */

const P = {
  eyeRx: 0,
  eyeRy: 1,
  eyeY: 2,
  eyeGap: 3, // jarak mata ke tengah
  mouthW: 4, // half-width
  mouthY: 5,
  mouthTop: 6, // offset control point lekuk atas
  mouthBot: 7, // offset control point lekuk bawah
  mouthOpen: 8, // 0 = garis, 1 = terbuka (terisi)
  browY: 9,
  browTilt: 10, // >0 = ujung dalam naik (khawatir)
  browOpacity: 11,
  cheek: 12,
  tilt: 13, // derajat
} as const;

type FaceCfg = Record<keyof typeof P, number>;

const FACE: Record<Mood, FaceCfg> = {
  idle: {
    eyeRx: 8,
    eyeRy: 10,
    eyeY: 46,
    eyeGap: 16,
    mouthW: 9,
    mouthY: 65,
    mouthTop: 5,
    mouthBot: 5,
    mouthOpen: 0,
    browY: 33,
    browTilt: 0,
    browOpacity: 0,
    cheek: 0,
    tilt: 0,
  },
  happy: {
    eyeRx: 9,
    eyeRy: 6.5,
    eyeY: 47,
    eyeGap: 17,
    mouthW: 11,
    mouthY: 64,
    mouthTop: 12,
    mouthBot: 12,
    mouthOpen: 0,
    browY: 33,
    browTilt: 0,
    browOpacity: 0,
    cheek: 0.35,
    tilt: 0,
  },
  excited: {
    eyeRx: 9.5,
    eyeRy: 12.5,
    eyeY: 45,
    eyeGap: 16,
    mouthW: 12,
    mouthY: 62,
    mouthTop: 6,
    mouthBot: 26,
    mouthOpen: 1,
    browY: 31,
    browTilt: 0,
    browOpacity: 0,
    cheek: 0.25,
    tilt: 0,
  },
  worried: {
    eyeRx: 8,
    eyeRy: 10.5,
    eyeY: 48,
    eyeGap: 16,
    mouthW: 8,
    mouthY: 71,
    mouthTop: -9,
    mouthBot: -9,
    mouthOpen: 0,
    browY: 35,
    browTilt: 4,
    browOpacity: 1,
    cheek: 0,
    tilt: 4,
  },
  sleepy: {
    eyeRx: 8.5,
    eyeRy: 3,
    eyeY: 50,
    eyeGap: 16,
    mouthW: 5,
    mouthY: 68,
    mouthTop: 2,
    mouthBot: 2,
    mouthOpen: 0,
    browY: 36,
    browTilt: 0,
    browOpacity: 0,
    cheek: 0.12,
    tilt: 5,
  },
  cheer: {
    eyeRx: 10,
    eyeRy: 11,
    eyeY: 45,
    eyeGap: 17,
    mouthW: 14,
    mouthY: 61,
    mouthTop: 8,
    mouthBot: 30,
    mouthOpen: 1,
    browY: 30,
    browTilt: 0,
    browOpacity: 0,
    cheek: 0.4,
    tilt: -6,
  },
};

const PARAM_KEYS = Object.keys(P) as (keyof typeof P)[];
const toVec = (cfg: FaceCfg): number[] => PARAM_KEYS.map((k) => cfg[k]);

const FACE_SPRING = { damping: 12, stiffness: 140, mass: 0.7 };

/* ───────────── Motion per mood (ritme sengaja beda-beda) ───────────── */

type MotionCfg = {
  breath: number;
  breathMs: number;
  float: number;
  floatMs: number;
  sway: number;
  swayMs: number;
  jump: number;
  up: number;
  down: number;
  pause: number;
  pulse: number;
  pulseMs: number;
};

const MOTION: Record<Mood, MotionCfg> = {
  idle: {
    breath: 0.03,
    breathMs: 1900,
    float: 1.6,
    floatMs: 2400,
    sway: 2,
    swayMs: 3300,
    jump: 0,
    up: 0,
    down: 0,
    pause: 0,
    pulse: 0,
    pulseMs: 0,
  },
  happy: {
    breath: 0.025,
    breathMs: 1600,
    float: 1.2,
    floatMs: 2100,
    sway: 2.5,
    swayMs: 2700,
    jump: 0,
    up: 0,
    down: 0,
    pause: 0,
    pulse: 0.035,
    pulseMs: 1100,
  },
  excited: {
    breath: 0.03,
    breathMs: 900,
    float: 0.6,
    floatMs: 1200,
    sway: 3,
    swayMs: 1300,
    jump: 6,
    up: 170,
    down: 190,
    pause: 260,
    pulse: 0,
    pulseMs: 0,
  },
  worried: {
    breath: 0.02,
    breathMs: 1100,
    float: 0.8,
    floatMs: 1500,
    sway: 1.5,
    swayMs: 240,
    jump: 0,
    up: 0,
    down: 0,
    pause: 0,
    pulse: 0,
    pulseMs: 0,
  },
  sleepy: {
    breath: 0.045,
    breathMs: 3000,
    float: 2,
    floatMs: 3600,
    sway: 3,
    swayMs: 4600,
    jump: 0,
    up: 0,
    down: 0,
    pause: 0,
    pulse: 0,
    pulseMs: 0,
  },
  cheer: {
    breath: 0.035,
    breathMs: 800,
    float: 0.5,
    floatMs: 1000,
    sway: 5,
    swayMs: 700,
    jump: 8,
    up: 150,
    down: 170,
    pause: 160,
    pulse: 0,
    pulseMs: 0,
  },
};

/* ───────────── Worklet helpers ───────────── */

type FaceState = {
  from: SharedValue<number[]>;
  to: SharedValue<number[]>;
  tFace: SharedValue<number>;
  tMouth: SharedValue<number>;
  blink: SharedValue<number>;
  lookX: SharedValue<number>;
  lookY: SharedValue<number>;
};

function param(s: FaceState, i: number) {
  "worklet";
  const t = i >= P.mouthW && i <= P.mouthOpen ? s.tMouth.value : s.tFace.value;
  const a = s.from.value[i];
  return a + (s.to.value[i] - a) * t;
}

function eyeGeom(s: FaceState, side: 1 | -1) {
  "worklet";
  return {
    cx: 50 + side * param(s, P.eyeGap) + s.lookX.value,
    cy: param(s, P.eyeY) + s.lookY.value,
    rx: Math.max(1, param(s, P.eyeRx)),
    ry: Math.max(1.2, param(s, P.eyeRy) * s.blink.value),
  };
}

function highlightGeom(s: FaceState, side: 1 | -1) {
  "worklet";
  const e = eyeGeom(s, side);
  const b = s.blink.value;
  const m = Math.min(e.rx, e.ry);
  return {
    cx: e.cx + e.rx * 0.32 - s.lookX.value * 0.35,
    cy: e.cy + e.ry * 0.36 - s.lookY.value * 0.35,
    r: Math.max(0.01, m * 0.14),
    opacity: Math.min(1, Math.max(0, (b - 0.35) / 0.4)) * 0.75,
  };
}

function browD(s: FaceState, side: 1 | -1) {
  "worklet";
  const gap = param(s, P.eyeGap);
  const rx = param(s, P.eyeRx);
  const y = param(s, P.browY);
  const tl = param(s, P.browTilt);
  const ox = 50 + side * (gap + rx * 0.9);
  const ix = 50 + side * (gap - rx * 0.9);
  const mx = (ox + ix) / 2;
  const my = y - 1.5;
  return `M${ox} ${y + tl} Q${mx} ${my} ${ix} ${y - tl}`;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/* ───────────── Component ───────────── */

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
  const reduceMotion = useReducedMotion();
  const moodRef = useRef<Mood>(mood);
  const phase = useRef(rand(0.9, 1.1)).current; // beda ritme tiap instance

  // face morph
  const from = useSharedValue<number[]>(toVec(FACE[mood]));
  const to = useSharedValue<number[]>(toVec(FACE[mood]));
  const tFace = useSharedValue(1);
  const tMouth = useSharedValue(1);
  const blink = useSharedValue(1);
  const lookX = useSharedValue(0);
  const lookY = useSharedValue(0);

  // body motion
  const breath = useSharedValue(1);
  const float = useSharedValue(0);
  const sway = useSharedValue(0);
  const bounce = useSharedValue(0);
  const pulse = useSharedValue(0);

  const state = useMemo<FaceState>(
    () => ({ from, to, tFace, tMouth, blink, lookX, lookY }),
    [from, to, tFace, tMouth, blink, lookX, lookY],
  );

  /* Morph mood: ambil posisi saat ini sebagai titik awal, lalu spring ke target */
  const initialised = useRef(false);
  useEffect(() => {
    moodRef.current = mood;
    if (!initialised.current) {
      initialised.current = true;
      return;
    }
    const next = toVec(FACE[mood]);
    const cur = from.value.map((v, i) => {
      const t = i >= P.mouthW && i <= P.mouthOpen ? tMouth.value : tFace.value;
      return v + (to.value[i] - v) * t;
    });
    cancelAnimation(tFace);
    cancelAnimation(tMouth);
    from.value = cur;
    to.value = next;
    if (reduceMotion) {
      tFace.value = 1;
      tMouth.value = 1;
      return;
    }
    tFace.value = 0;
    tMouth.value = 0;
    tFace.value = withSpring(1, FACE_SPRING);
    tMouth.value = withDelay(70, withSpring(1, FACE_SPRING)); // stagger
  }, [mood, reduceMotion, from, to, tFace, tMouth]);

  /* Motion loop per mood */
  useEffect(() => {
    const m = MOTION[mood];
    cancelAnimation(breath);
    cancelAnimation(float);
    cancelAnimation(sway);
    cancelAnimation(bounce);
    cancelAnimation(pulse);

    if (reduceMotion) {
      breath.value = 1;
      float.value = 0;
      sway.value = 0;
      bounce.value = 0;
      pulse.value = 0;
      return;
    }

    const sine = Easing.inOut(Easing.sin);
    const k = phase;

    breath.value = withRepeat(
      withSequence(
        withTiming(1 + m.breath, { duration: m.breathMs * k, easing: sine }),
        withTiming(1, { duration: m.breathMs * k, easing: sine }),
      ),
      -1,
    );
    float.value = withRepeat(
      withSequence(
        withTiming(-m.float, { duration: m.floatMs * k, easing: sine }),
        withTiming(0, { duration: m.floatMs * k, easing: sine }),
      ),
      -1,
    );
    sway.value = withRepeat(
      withSequence(
        withTiming(m.sway, { duration: (m.swayMs * k) / 2, easing: sine }),
        withTiming(-m.sway, { duration: m.swayMs * k, easing: sine }),
        withTiming(0, { duration: (m.swayMs * k) / 2, easing: sine }),
      ),
      -1,
    );

    if (m.jump > 0) {
      bounce.value = withRepeat(
        withSequence(
          withTiming(-m.jump, {
            duration: m.up,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(0, { duration: m.down, easing: Easing.in(Easing.quad) }),
          withTiming(2.5, { duration: 60, easing: Easing.out(Easing.quad) }), // landing squash
          withSpring(0, { damping: 9, stiffness: 300 }),
          withTiming(0, { duration: m.pause }),
        ),
        -1,
      );
    } else {
      bounce.value = withTiming(0, { duration: 200 });
    }

    if (m.pulse > 0) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: m.pulseMs * k, easing: sine }),
          withTiming(0, { duration: m.pulseMs * k, easing: sine }),
        ),
        -1,
      );
    } else {
      pulse.value = withTiming(0, { duration: 200 });
    }

    return () => {
      cancelAnimation(breath);
      cancelAnimation(float);
      cancelAnimation(sway);
      cancelAnimation(bounce);
      cancelAnimation(pulse);
    };
  }, [mood, reduceMotion, phase, breath, float, sway, bounce, pulse]);

  /* Kedip natural: interval acak, durasi bervariasi, kadang double blink */
  useEffect(() => {
    if (reduceMotion) {
      blink.value = 1;
      return;
    }
    let id: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      const m = moodRef.current;
      const slow = m === "sleepy";
      const close = slow ? 380 : rand(70, 120);
      const open = slow ? 520 : rand(110, 180);
      const closeAnim = () =>
        withTiming(0.05, { duration: close, easing: Easing.in(Easing.quad) });
      const openAnim = () =>
        withTiming(1, { duration: open, easing: Easing.out(Easing.cubic) });

      const double = !slow && Math.random() < 0.2;
      blink.value = double
        ? withSequence(
            closeAnim(),
            openAnim(),
            withTiming(1, { duration: 90 }),
            closeAnim(),
            openAnim(),
          )
        : withSequence(closeAnim(), openAnim());

      const spent = (close + open) * (double ? 2 : 1) + (double ? 90 : 0);
      const wait = slow
        ? rand(1800, 3500)
        : m === "excited" || m === "cheer"
          ? rand(2000, 3500)
          : rand(2500, 5500);
      id = setTimeout(tick, spent + wait);
    };

    id = setTimeout(tick, rand(1200, 3000));
    return () => {
      if (id) clearTimeout(id);
      cancelAnimation(blink);
    };
  }, [reduceMotion, blink]);

  /* Eye tracking halus */
  useEffect(() => {
    if (reduceMotion) {
      lookX.value = 0;
      lookY.value = 0;
      return;
    }
    let id: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      const m = moodRef.current;
      const amp =
        m === "sleepy" ? 0 : m === "excited" || m === "cheer" ? 1.2 : 2;
      const center = Math.random() < 0.35;
      const cfg = {
        duration: rand(260, 460),
        easing: Easing.out(Easing.cubic),
      };
      lookX.value = withTiming(center ? 0 : rand(-amp, amp), cfg);
      lookY.value = withTiming(center ? 0 : rand(-amp, amp) * 0.5, cfg);
      id = setTimeout(tick, rand(1200, 4000));
    };

    id = setTimeout(tick, rand(800, 2000));
    return () => {
      if (id) clearTimeout(id);
      cancelAnimation(lookX);
      cancelAnimation(lookY);
    };
  }, [reduceMotion, lookX, lookY]);

  /* Bersihkan semua saat unmount */
  useEffect(
    () => () => {
      cancelAnimation(tFace);
      cancelAnimation(tMouth);
    },
    [tFace, tMouth],
  );

  /* ───────── Animated props / style ───────── */

  const leftEye = useAnimatedProps(() => eyeGeom(state, -1));
  const rightEye = useAnimatedProps(() => eyeGeom(state, 1));
  const leftShine = useAnimatedProps(() => highlightGeom(state, -1));
  const rightShine = useAnimatedProps(() => highlightGeom(state, 1));
  const leftBrow = useAnimatedProps(() => ({
    d: browD(state, -1),
    opacity: param(state, P.browOpacity),
  }));
  const rightBrow = useAnimatedProps(() => ({
    d: browD(state, 1),
    opacity: param(state, P.browOpacity),
  }));
  const cheekProps = useAnimatedProps(() => ({
    opacity: Math.max(0, param(state, P.cheek)),
  }));
  const mouthProps = useAnimatedProps(() => {
    const w = Math.max(1, param(state, P.mouthW));
    const y = param(state, P.mouthY);
    const top = param(state, P.mouthTop);
    const bot = param(state, P.mouthBot);
    const x1 = 50 - w;
    const x2 = 50 + w;
    return {
      d: `M${x1} ${y} Q50 ${y + top} ${x2} ${y} Q50 ${y + bot} ${x1} ${y} Z`,
      fillOpacity: Math.min(1, Math.max(0, param(state, P.mouthOpen))),
    };
  });

  const bodyStyle = useAnimatedStyle(() => {
    const y = bounce.value;
    const kk = y < 0 ? 0.012 : 0.03; // stretch saat naik, squash saat mendarat
    const sy = breath.value * (1 - y * kk + pulse.value * 0.03);
    const sx = breath.value * (1 + y * kk * 0.8 - pulse.value * 0.02);
    const tilt = param(state, P.tilt) + sway.value;
    return {
      transform: [
        { translateY: float.value + y + (1 - sy) * size * 0.5 }, // squash menapak ke bawah
        { rotate: `${tilt}deg` },
        { scaleX: sx },
        { scaleY: sy },
      ],
    };
  });

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? mood}
      style={[{ width: size, height: size }, bodyStyle]}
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
        {/* antena */}
        <Path
          d="M50 18 L50 10"
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Circle cx="50" cy="7" r="4.5" fill={color} />

        {/* kepala squircle */}
        <Path
          d="M50 16 C82 16 94 28 94 54 C94 80 82 92 50 92 C18 92 6 80 6 54 C6 28 18 16 50 16 Z"
          fill={bg}
        />
        {/* layar wajah */}
        <Path
          d="M50 24 C76 24 86 33 86 54 C86 75 76 84 50 84 C24 84 14 75 14 54 C14 33 24 24 50 24 Z"
          fill={color}
          opacity={0.12}
        />
        {/* kilau di kepala */}
        <Ellipse
          cx="26"
          cy="30"
          rx="9"
          ry="3.6"
          fill={color}
          opacity={0.28}
          rotation={-32}
          origin="26, 30"
        />

        {/* pipi */}
        <AnimatedEllipse
          cx="25"
          cy="62"
          rx="6.5"
          ry="3.8"
          fill={color}
          animatedProps={cheekProps}
        />
        <AnimatedEllipse
          cx="75"
          cy="62"
          rx="6.5"
          ry="3.8"
          fill={color}
          animatedProps={cheekProps}
        />

        {/* alis */}
        <AnimatedPath
          stroke={color}
          strokeWidth={3.5}
          strokeLinecap="round"
          fill="none"
          animatedProps={leftBrow}
        />
        <AnimatedPath
          stroke={color}
          strokeWidth={3.5}
          strokeLinecap="round"
          fill="none"
          animatedProps={rightBrow}
        />

        {/* mata + pantulan */}
        <AnimatedEllipse fill={color} animatedProps={leftEye} />
        <AnimatedEllipse fill={color} animatedProps={rightEye} />
        <AnimatedCircle fill={bg} animatedProps={leftShine} />
        <AnimatedCircle fill={bg} animatedProps={rightShine} />

        {/* mulut */}
        <AnimatedPath
          stroke={color}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={color}
          animatedProps={mouthProps}
        />
      </Svg>
    </Animated.View>
  );
}

export default RobotFace;
