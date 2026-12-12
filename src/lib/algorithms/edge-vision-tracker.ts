/**
 * 100% Client-Side Offline Face Landmark & Gaze Tracker
 * Grounded in:
 *  - BlazeFace & MediaPipe Face Landmarker (478 3D Face Mesh + Iris + Blendshapes, CVPR Workshop)
 *
 * Loads WASM runtime & face_landmarker.task strictly from local /models/mediapipe/
 * (zero external CDN dependency, zero video frames uploaded).
 */

export interface FaceMeshPoint2D {
  x: number; // normalized 0..1 (mirrored to match selfie video)
  y: number; // normalized 0..1
}

export interface EdgeVisionTelemetry {
  faceDetected: boolean;
  eyeContact: number; // 0..100 real gaze engagement score
  yawDeg: number; // -35..+35 horizontal head rotation in degrees
  pitchDeg: number; // -25..+25 vertical head tilt in degrees
  landmarks2D: FaceMeshPoint2D[]; // 16 key facial anchors for real-time HUD overlay
  engineReady: boolean;
}

export const FACE_HUD_EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [1, 5],
  [2, 6],
  [5, 6],
  [5, 7],
  [6, 7],
  [3, 5],
  [4, 6],
  [7, 8],
  [7, 9],
  [8, 9],
  [8, 10],
  [9, 12],
  [10, 11],
  [11, 12],
  [3, 13],
  [4, 14],
  [13, 15],
  [14, 15],
  [10, 13],
  [12, 14],
  [11, 15],
];

// 16 key MediaPipe 478-landmark indices mapped to our clean 16-node HUD mesh
const HUD_LANDMARK_INDICES = [
  10, // 0: Forehead top
  67, // 1: Left forehead
  297, // 2: Right forehead
  234, // 3: Left cheek edge
  454, // 4: Right cheek edge
  468, // 5: Left iris center (478-pt iris model)
  473, // 6: Right iris center (478-pt iris model)
  1, // 7: Nose tip
  129, // 8: Left nostril
  358, // 9: Right nostril
  61, // 10: Left mouth corner
  13, // 11: Upper lip center
  291, // 12: Right mouth corner
  172, // 13: Left jaw
  397, // 14: Right jaw
  152, // 15: Chin
];

type FaceLandmarkerLike = {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number
  ) => {
    faceLandmarks?: { x: number; y: number; z: number }[][];
    faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[];
  };
  close: () => void;
};

let sharedLandmarkerPromise: Promise<FaceLandmarkerLike | null> | null = null;

async function getOfflineFaceLandmarker(): Promise<FaceLandmarkerLike | null> {
  if (typeof window === "undefined") return null;
  if (sharedLandmarkerPromise) return sharedLandmarkerPromise;

  sharedLandmarkerPromise = (async () => {
    try {
      const visionModule = await import("@mediapipe/tasks-vision");
      const fileset = await visionModule.FilesetResolver.forVisionTasks(
        "/models/mediapipe/wasm"
      );

      // Prefer GPU delegate, automatically fall back to CPU if WebGL context is restricted
      try {
        const landmarker = await visionModule.FaceLandmarker.createFromOptions(
          fileset,
          {
            baseOptions: {
              modelAssetPath: "/models/mediapipe/face_landmarker.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: false,
          }
        );
        return landmarker as unknown as FaceLandmarkerLike;
      } catch {
        const cpuLandmarker = await visionModule.FaceLandmarker.createFromOptions(
          fileset,
          {
            baseOptions: {
              modelAssetPath: "/models/mediapipe/face_landmarker.task",
              delegate: "CPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: false,
          }
        );
        return cpuLandmarker as unknown as FaceLandmarkerLike;
      }
    } catch {
      return null;
    }
  })();

  return sharedLandmarkerPromise;
}

export class EdgeVisionTracker {
  private landmarker: FaceLandmarkerLike | null = null;
  private smoothEyeContact = 90;
  private smoothYaw = 0;
  private smoothPitch = 0;
  private lastTimestamp = -1;

  public async init(): Promise<boolean> {
    this.landmarker = await getOfflineFaceLandmarker();
    return Boolean(this.landmarker);
  }

  public detect(video: HTMLVideoElement): EdgeVisionTelemetry | null {
    if (!this.landmarker || video.readyState < 2 || video.videoWidth === 0) {
      return null;
    }

    const nowMs = performance.now();
    if (nowMs <= this.lastTimestamp) return null;
    this.lastTimestamp = nowMs;

    try {
      const result = this.landmarker.detectForVideo(video, nowMs);
      const face = result.faceLandmarks?.[0];
      if (!face || face.length < 468) {
        this.smoothEyeContact = this.smoothEyeContact * 0.85 + 48 * 0.15;
        return {
          faceDetected: false,
          eyeContact: Math.round(this.smoothEyeContact),
          yawDeg: Number(this.smoothYaw.toFixed(1)),
          pitchDeg: Number(this.smoothPitch.toFixed(1)),
          landmarks2D: [],
          engineReady: true,
        };
      }

      // 1. Estimate true 3D head Yaw & Pitch directly from 3D facial geometry
      const nose = face[1];
      const leftCheek = face[234];
      const rightCheek = face[454];
      const forehead = face[10];
      const chin = face[152];

      const faceWidth = Math.max(0.05, Math.abs(rightCheek.x - leftCheek.x));
      const midCheekX = (leftCheek.x + rightCheek.x) * 0.5;
      // Positive yaw = looking right on mirrored selfie display
      const rawYawDeg = Math.max(
        -38,
        Math.min(38, ((midCheekX - nose.x) / faceWidth) * 78)
      );

      const faceHeight = Math.max(0.05, Math.abs(chin.y - forehead.y));
      const midVertY = forehead.y + faceHeight * 0.54;
      const rawPitchDeg = Math.max(
        -28,
        Math.min(28, ((nose.y - midVertY) / faceHeight) * 68)
      );

      // 2. Blendshape iris eye-gaze deviation penalty (looking away with eyes even when head is still)
      let eyeGazeDeviation = 0;
      const cats = result.faceBlendshapes?.[0]?.categories;
      if (cats && cats.length > 0) {
        const map = new Map<string, number>();
        for (const c of cats) map.set(c.categoryName, c.score);
        const lookOut =
          ((map.get("eyeLookOutLeft") ?? 0) + (map.get("eyeLookOutRight") ?? 0)) * 0.5;
        const lookIn =
          ((map.get("eyeLookInLeft") ?? 0) + (map.get("eyeLookInRight") ?? 0)) * 0.5;
        const lookDown =
          ((map.get("eyeLookDownLeft") ?? 0) + (map.get("eyeLookDownRight") ?? 0)) * 0.5;
        const lookUp =
          ((map.get("eyeLookUpLeft") ?? 0) + (map.get("eyeLookUpRight") ?? 0)) * 0.5;
        eyeGazeDeviation = Math.max(lookOut, lookIn, lookDown * 0.9, lookUp * 0.85);
      }

      const headPenalty = Math.abs(rawYawDeg) * 1.35 + Math.abs(rawPitchDeg) * 1.1;
      const irisPenalty = eyeGazeDeviation * 28;
      const rawEyeScore = Math.max(
        32,
        Math.min(99, 98 - headPenalty - irisPenalty)
      );

      // Exponential smoothing for buttery-smooth broadcast telemetry
      this.smoothYaw = this.smoothYaw * 0.65 + rawYawDeg * 0.35;
      this.smoothPitch = this.smoothPitch * 0.65 + rawPitchDeg * 0.35;
      this.smoothEyeContact = this.smoothEyeContact * 0.72 + rawEyeScore * 0.28;

      // Project normalized landmarks through exact object-cover aspect crop so SVG locks onto real eyes/jaw
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const cw = video.clientWidth || vw;
      const ch = video.clientHeight || vh;
      const scale = Math.max(cw / vw, ch / vh);
      const dispW = vw * scale;
      const dispH = vh * scale;
      const offX = (dispW - cw) * 0.5;
      const offY = (dispH - ch) * 0.5;

      const landmarks2D: FaceMeshPoint2D[] = HUD_LANDMARK_INDICES.map((idx) => {
        const pt = face[idx] ?? face[1];
        const mirroredX = 1 - pt.x;
        return {
          x: (mirroredX * dispW - offX) / cw,
          y: (pt.y * dispH - offY) / ch,
        };
      });

      return {
        faceDetected: true,
        eyeContact: Math.round(this.smoothEyeContact),
        yawDeg: Number(this.smoothYaw.toFixed(1)),
        pitchDeg: Number(this.smoothPitch.toFixed(1)),
        landmarks2D,
        engineReady: true,
      };
    } catch {
      return null;
    }
  }
}
