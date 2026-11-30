declare module 'threejs-components/build/cursors/tubes1.min.js' {
  export interface TubesCursorInstance {
    tubes: {
      setColors: (colors: string[]) => void;
      setLightsColors: (colors: string[]) => void;
      setLightsIntensity?: (intensity: number) => void;
    };
    three: {
      maxPixelRatio: number;
      minPixelRatio: number;
      resize: () => void;
      renderer?: { setAnimationLoop: (fn: null | (() => void)) => void };
    };
    dispose: () => void;
  }

  export default function TubesCursor(
    canvas: HTMLCanvasElement,
    options?: {
      tubes?: {
        colors?: string[];
        lights?: { intensity?: number; colors?: string[] };
      };
    },
  ): TubesCursorInstance;
}
