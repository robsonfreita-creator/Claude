import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  random,
} from "remotion";

/**
 * A minimal, self-contained Remotion composition.
 *
 * Register it in Root.tsx like this:
 *
 *   <Composition
 *     id="HelloWorld"
 *     component={HelloWorld}
 *     durationInFrames={150}   // 5s at 30fps
 *     fps={30}
 *     width={1920}
 *     height={1080}
 *     defaultProps={{ title: "Olá, Remotion!" }}
 *   />
 *
 * Render it:
 *   npx remotion render HelloWorld out/hello.mp4
 */

type Props = {
  title: string;
};

// A field of twinkling stars. Positions come from `random(seed)` so the layout
// is identical on every render (never Math.random in Remotion).
const Starfield: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1026" }}>
      {new Array(80).fill(0).map((_, i) => {
        const x = random(`x-${i}`) * width;
        const y = random(`y-${i}`) * height;
        // Each star twinkles on its own phase, driven only by the frame.
        const twinkle =
          0.3 + 0.7 * Math.abs(Math.sin(frame / 20 + random(`p-${i}`) * 10));
        const size = 1 + random(`s-${i}`) * 2;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              backgroundColor: "white",
              opacity: twinkle,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// The title springs up and fades in.
const Title: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // spring() eases 0 -> 1 with natural physics; good for entrances.
  const enter = spring({ frame, fps, config: { damping: 12, mass: 0.6 } });
  const translateY = interpolate(enter, [0, 1], [60, 0]);

  // opacity fades in over the first 20 frames, then holds (clamped).
  const opacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <h1
        style={{
          fontFamily: "system-ui, sans-serif",
          fontSize: 120,
          fontWeight: 800,
          color: "white",
          margin: 0,
          opacity,
          transform: `translateY(${translateY}px) scale(${enter})`,
          textShadow: "0 8px 40px rgba(0,0,0,0.5)",
        }}
      >
        {text}
      </h1>
    </AbsoluteFill>
  );
};

// A subtitle that slides in later, timed with <Sequence>.
const Subtitle: React.FC = () => {
  const frame = useCurrentFrame(); // re-based to 0 by the Sequence
  const translateX = interpolate(frame, [0, 25], [-200, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = interpolate(frame, [0, 25], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <p
        style={{
          fontFamily: "system-ui, sans-serif",
          fontSize: 44,
          color: "#8fb8ff",
          marginTop: 200,
          transform: `translateX(${translateX}px)`,
          opacity,
        }}
      >
        vídeos feitos com código React
      </p>
    </AbsoluteFill>
  );
};

export const HelloWorld: React.FC<Props> = ({ title }) => {
  return (
    <AbsoluteFill>
      {/* Layer 1: animated background */}
      <Starfield />

      {/* Layer 2: title, on screen for the whole video */}
      <Title text={title} />

      {/* Layer 3: subtitle appears at frame 45 and stays for 90 frames */}
      <Sequence from={45} durationInFrames={90}>
        <Subtitle />
      </Sequence>
    </AbsoluteFill>
  );
};
