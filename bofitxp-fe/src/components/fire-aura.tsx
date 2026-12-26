import {
  Blur,
  Canvas,
  ColorMatrix,
  Group,
  Paint,
  Path,
  rect,
  rrect,
  Skia,
  useClock,
} from "@shopify/react-native-skia";
import { View } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";
import { palette } from "@/constants/theme";

// Kecepatan gerak robot dalam px/detik
export type Wind = { x: SharedValue<number>; y: SharedValue<number> };

// Semua angka di bawah memakai ruang desain asli CSS ($fireSize = 500)
const FIRE = 500;
const BURN = 100;
const COUNT = 40;

const random = (max: number) => 1 + Math.floor(Math.random() * max);

// 40 .burn.heat (tipis) + 40 .burn (lebih tebal)
const BURNS = Array.from({ length: COUNT * 2 }, (_, i) => ({
  x: FIRE / 2 - BURN / 2 + random(FIRE) - FIRE / 2,
  height: random(i < COUNT ? 10 : BURN / 2),
  duration: random(2000) + 1000,
}));

// Bagian oranye: segitiga bawah dari kotak (border-bottom transparan)
const BASE = Skia.Path.MakeFromSVGString("M0 500 L250 250 L500 500 Z")!;
const CLIP = rrect(rect(0, 0, FIRE, FIRE), FIRE * 0.4, FIRE * 0.4);

// Pengganti contrast(30): ambang batas pada alpha, supaya latar tetap transparan
const GOO = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 30, -14.5];

export function FireAura({
  size,
  color = palette.violetHover,
  reduceMotion,
  wind,
}: {
  size: number;
  color?: string;
  reduceMotion: boolean;
  wind?: Wind;
}) {
  const clock = useClock();

  const burns = useDerivedValue(() => {
    const time = (reduceMotion ? 0 : clock.value) + 3000;
    const path = Skia.Path.Make();
    for (const b of BURNS) {
      const p = (time % b.duration) / b.duration;
      const y = FIRE * 1.5 - p * (FIRE + BURN);
      path.addOval({ x: b.x, y, width: BURN, height: b.height });
    }
    return path;
  }, [reduceMotion]);

  // Arah api = ke atas + lawan arah gerak
  const flow = useDerivedValue(() => {
    const active = wind && !reduceMotion;
    const dx = active ? -wind.x.value / 400 : 0;
    const dy = -1 + (active ? -wind.y.value / 400 : 0);
    const stretch = Math.min(1.6, Math.max(0.8, Math.hypot(dx, dy)));
    return [{ rotate: Math.atan2(dx, -dy) }, { scaleY: stretch }];
  }, [wind, reduceMotion]);

  // Atur dua angka ini untuk mengubah lebar dan tinggi api
  const scaleX = (size * 2.4) / FIRE;
  const scaleY = (size * 2) / (FIRE / 2);

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        // diperbesar supaya api tidak terpotong saat berputar
        left: -size * 1.5,
        top: -size * 1.5,
        width: size * 4,
        height: size * 4,
      }}
    >
      <Canvas style={{ flex: 1 }}>
        {/* berputar pada titik tengah wajah robot */}
        <Group origin={{ x: size * 2, y: size * 2 }} transform={flow}>
          <Group
            transform={[
              { translateX: size * 2 - (FIRE / 2) * scaleX },
              { translateY: size * 2.45 - FIRE * scaleY },
              { scaleX },
              { scaleY },
            ]}
          >
            {/* luar: contrast, dalam: blur. Urutannya sama dengan CSS */}
            <Group
              layer={
                <Paint>
                  <ColorMatrix matrix={GOO} />
                </Paint>
              }
            >
              <Group
                layer={
                  <Paint>
                    <Blur blur={20} />
                  </Paint>
                }
              >
                <Group clip={CLIP}>
                  <Path path={BASE} color={color} />
                </Group>
                {/* lingkaran hitam di CSS = "melubangi" api */}
                <Path path={burns} color="black" blendMode="dstOut" />
              </Group>
            </Group>
          </Group>
        </Group>
      </Canvas>
    </View>
  );
}
