---
name: remotion
description: Create videos programmatically with Remotion and React. Use whenever the task is to build, edit, animate, or render a video composition — MP4/GIF/WebM output, motion graphics, animated text/logos, data-driven videos, video from images/audio, transitions, or anything using <Composition>, <Sequence>, <AbsoluteFill>, useCurrentFrame, interpolate, or spring.
---

# Remotion — building videos with React

Remotion renders videos frame-by-frame from React components. Every frame is a
pure function of the current frame number: given frame `N`, the component must
always draw exactly the same pixels. There is no wall-clock time, no
interactivity, and no asynchronous state during rendering.

## Mental model (read this first)

- The renderer mounts your component once per frame and screenshots it.
- Read the current frame with `const frame = useCurrentFrame()`.
- Drive **every** visual change from `frame` (positions, opacity, scale, text).
- Deterministic only: same frame in → same pixels out. No `Date.now()`,
  no `Math.random()` (use Remotion's `random()`), no network fetches during render.

## Project structure

A Remotion project registers compositions in a Root component that is mounted
via `registerRoot`.

```tsx
// src/index.ts
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";
registerRoot(RemotionRoot);
```

```tsx
// src/Root.tsx
import { Composition } from "remotion";
import { MyVideo } from "./MyVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MyVideo"          // unique id, used on the CLI
      component={MyVideo}
      durationInFrames={150} // total length in frames
      fps={30}               // frames per second
      width={1920}
      height={1080}
      defaultProps={{ title: "Hello" }}
    />
  );
};
```

- `durationInFrames / fps = seconds`. 150 frames at 30fps = 5s.
- Props passed to the composition must be serializable (they can be overridden
  from the CLI with `--props`). Type them and give `defaultProps`.

## Media components

Use Remotion's media tags, **not** raw HTML `<video>`/`<img>`/`<audio>` — the
renderer needs to control loading and seeking per frame.

- `<OffthreadVideo src={staticFile("clip.mp4")} />` — embed a video. Props:
  `startFrom` / `endAt` (trim, in frames), `volume`, `playbackRate`. Prefer
  `<OffthreadVideo>` over `<Video>` for rendering accuracy.
- `<Img src={...} />` — a static image that blocks the frame until loaded.
- `<Gif src={...} />` from `@remotion/gif` — an animated GIF driven by the frame.
- `<Audio src={...} />` — sound. Trim with `startFrom` / `endAt` (frames),
  set `volume` (a number, or a function of frame for fades).

Load bundled assets from the `public/` folder with `staticFile("name.ext")`.

## Layout & timing

- `<AbsoluteFill>` — a `position: absolute` box filling the frame. Stack
  several to layer elements (later children render on top). Great for
  backgrounds + content + overlays.
- `<Sequence from={30} durationInFrames={60}>` — shows children only during
  that window, and **re-bases the clock**: inside the sequence,
  `useCurrentFrame()` returns 0 at frame 30. This is how you time elements in.
- `<Series>` — plays children one after another. Each
  `<Series.Sequence durationInFrames={n}>` runs for `n` frames, then the next.
- `<TransitionSeries>` from `@remotion/transitions` — like `Series` but with
  transitions (`fade()`, `slide()`, `wipe()`) between segments via
  `<TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 15})} />`.

## Animation

Everything animates off `frame`.

```tsx
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

const frame = useCurrentFrame();
const { fps, durationInFrames } = useVideoConfig();

// Linear/eased mapping from a frame range to a value range.
const opacity = interpolate(frame, [0, 20], [0, 1], {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp", // ALWAYS clamp unless you want values to run past the range
});

// Natural, physics-based motion — great for entrances.
const scale = spring({ frame, fps, config: { damping: 200 } });
```

- `interpolate(input, inputRange, outputRange, options)` — map ranges. Almost
  always pass `extrapolateLeft/Right: "clamp"` so values hold at the edges.
- `spring({ frame, fps, config })` — returns a value easing 0→1 with spring
  physics. Tune with `config: { damping, mass, stiffness }`.
- `random("seed")` from `remotion` — deterministic pseudo-random in [0,1). Use
  this instead of `Math.random()` so renders are reproducible. Seed per-item
  (e.g. `random(\`star-${i}\`)`) for stable particle layouts.

## Making UI components (the constraints)

Remotion components are **pure and frame-driven**. They must NOT:

- use `useState` / `useEffect` for animation, event handlers (`onClick`), or
  any interactivity — there is no user during render;
- read wall-clock time (`Date.now`, `new Date`) or use `Math.random`;
- perform async work (fetch, timers) as part of what's drawn — data must be
  available synchronously (pass via props, or use `delayRender`/`continueRender`
  only for genuine async asset loading, resolved deterministically).

Everything that moves is computed from `useCurrentFrame()`. Style with normal
CSS/inline styles; the whole DOM is captured each frame.

## Rendering (CLI)

```bash
npx remotion studio                 # interactive preview in the browser
npx remotion render MyVideo out/video.mp4
npx remotion render MyVideo out/video.mp4 --props='{"title":"Hi"}'
npx remotion still MyVideo out/frame.png --frame=30   # single frame
```

See `examples/HelloWorld.tsx` in this skill for a minimal, self-contained
composition demonstrating `interpolate`, `spring`, `Sequence`, and
`AbsoluteFill`.
