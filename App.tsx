import { Paths } from 'expo-file-system';
import { useKeepAwake } from 'expo-keep-awake';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  type AlertButton,
  AppState,
  type AppStateStatus,
  type GestureResponderEvent,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  type CameraController,
  type CameraRef,
  CommonResolutions,
  type Recorder,
  useCameraDevice,
  useCameraPermission,
  useMicrophonePermission,
  VisionCamera,
} from 'react-native-vision-camera';
import { useCaptureButtons } from './modules/capture-buttons';
import ClipJoiner from './modules/clip-joiner';
import ShareMenu from './modules/share-menu';
import { recordedCount, sceneHeaderLabel } from './src/a11y';
import { type Capture, fpsNote, resolutionNote } from './src/captureNote';
import { IconButton, Pill, RecordButton, SceneDots } from './src/components/Controls';
import { ExportSheet } from './src/components/ExportSheet';
import { Guides } from './src/components/Guides';
import { MicNotice } from './src/components/MicNotice';
import { SavedSheet } from './src/components/SavedSheet';
import { SceneEditor } from './src/components/SceneEditor';
import { ScriptCard } from './src/components/ScriptCard';
import { ScriptEditor } from './src/components/ScriptEditor';
import { ScriptList } from './src/components/ScriptList';
import { SettingsSheet } from './src/components/SettingsSheet';
import { TakePlayer } from './src/components/TakePlayer';
import { type ExportKind, exportRows, leftOutNote, savedRow, saveVideos, singleTakes, someSaved, type Take, takesOf, type Video } from './src/exporter';
import { clampExposure, exposureStep } from './src/exposure';
import { faceBand } from './src/faceBand';
import { cameraLayout, finishFrame, HEADER, surroundWidth, trimFrame } from './src/frame';
import { activeScript, duplicateScript, newId, removeScript } from './src/library';
import { brighten, fitLook, type Locks, type Look, longestExposure, lookToApply, shouldTakeLook } from './src/look';
import { pro } from './src/pro';
import { clipsIn, editScene, sameWords, type Scene, versionedScene } from './src/project';
import { insetsFor } from './src/safeZones';
import { createSaver } from './src/saver';
import { startedInTime } from './src/startLimit';
import { lowStorageWarning } from './src/storage';
import {
  clearExports,
  clipUri,
  copyForExport,
  deleteClip,
  deletePath,
  fileUri,
  hasFootage,
  joinedOutputUri,
  keepTake,
  loadLibrary,
  planScript,
  saveLibrary,
  type Script,
  type Scripts,
} from './src/store';
import { colors, radius, scriptSize, space, touch, type } from './src/theme';
import { formatDuration, readingSeconds } from './src/timing';
import { takeSeconds, type Trim } from './src/trim';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <PermissionGate />
    </SafeAreaProvider>
  );
}

/** A finished take under review. `clip` is its name once it is in the clips folder, where a restart finds it. */
type Pending = { path: string; scene: number; duration: number; clip?: string; trim?: Trim };

function PermissionGate() {
  useKeepAwake();
  const camPerm = useCameraPermission();
  const micPerm = useMicrophonePermission();
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    (async () => {
      if (!camPerm.hasPermission && camPerm.canRequestPermission) await camPerm.requestPermission();
      if (!micPerm.hasPermission && micPerm.canRequestPermission) await micPerm.requestPermission();
      setAsked(true);
    })();
    // Ask once on launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!camPerm.hasPermission) {
    if (!asked) return <View style={styles.fill} />;
    return (
      <View style={[styles.fill, styles.center, { padding: space(4), gap: space(2) }]}>
        <Text style={styles.emptyTitle}>Cuecard needs the camera</Text>
        <Text style={styles.emptyText}>Turn on Camera and Microphone for Cuecard in Settings, then come back.</Text>
        <Pill label="Open Settings" onPress={() => Linking.openSettings()} />
      </View>
    );
  }
  // Not before the user has answered the first question, or the notice would flash behind it.
  return <RecorderScreen micGranted={micPerm.hasPermission} micOff={asked && !micPerm.hasPermission} />;
}

function RecorderScreen({ micGranted, micOff }: { micGranted: boolean; micOff: boolean }) {
  const { width: W, height: H } = useWindowDimensions();
  const landscape = W > H;
  const safe = useSafeAreaInsets();
  const layout = useMemo(() => cameraLayout(W, H, safe), [W, H, safe]);
  const { frame, between, edge, chip, buttonBottom, buttonGap } = layout;
  const surround = surroundWidth(frame);
  const frameBox = { position: 'absolute', left: frame.x, top: frame.y, width: frame.width, height: frame.height } as const;
  // Measured edges of the cue card (top) and the record controls (bottom), for the face band.
  const [clearTop, setClearTop] = useState(0);
  const [clearBottom, setClearBottom] = useState(H);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(null), 1800);
    return () => clearTimeout(t);
  }, [saved]);

  const [lib, setLib] = useState<Scripts>(loadLibrary);
  const [saver] = useState(() =>
    createSaver<Scripts>({
      save: saveLibrary,
      remove: deleteClip,
      onFail: () => {
        setSaved(null);
        Alert.alert(
          'Could not save',
          'The phone may be full. Keep Cuecard open, free up some space, then come back: it tries again by itself.',
        );
      },
    }),
  );
  useEffect(() => saver.save(lib), [saver, lib]);
  const script = activeScript(lib);
  const scenes = script?.scenes ?? [];
  const current = script?.current ?? 0;
  const settings = lib.settings;

  const [position, setPosition] = useState<'front' | 'back'>('front');
  const device = useCameraDevice(position);
  const neutralZoom = device ? (device.zoomLensSwitchFactors[0] ?? device.minZoom) : 1;
  const [zoom, setZoom] = useState(1);
  useEffect(() => setZoom(neutralZoom), [device?.id, neutralZoom]);
  const exposureRange =
    device?.supportsExposureBias ? { min: device.minExposureBias, max: device.maxExposureBias } : null;
  // Saved with the settings, so every scene and every new session films at the same brightness.
  const exposure = exposureRange ? clampExposure(Number.isFinite(settings.exposure) ? settings.exposure : 0, exposureRange, exposureStep(Platform.OS)) : 0;
  const maxFps = device ? Math.max(0, ...device.supportedFPSRanges.map((r) => r.max)) : 60;
  const locks: Locks = {
    exposure: !!device?.supportsExposureLocking,
    whiteBalance: !!device?.supportsWhiteBalanceLocking,
    focus: !!device?.supportsFocusLocking,
  };

  const [appState, setAppState] = useState<AppStateStatus>('active');
  // When the app left the screen during a take, or 0. iPhone reports the finished file only once the app is
  // back, so the time away must not count as part of the take.
  const leftAt = useRef(0);
  const appActive = appState === 'active';
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      // Noted here, not in an effect, which may not run until the app is back.
      if (next === 'background') leftAt.current = Date.now();
      setAppState(next);
    });
    return () => sub.remove();
  }, []);
  // Back from freeing up space: try a failed save again.
  const wasAway = useRef(false);
  useEffect(() => {
    if (appActive && wasAway.current) saver.retry(lib);
    wasAway.current = !appActive;
    // Only coming back to the app triggers a retry; every change to lib already saves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appActive]);

  const [sheet, setSheet] = useState(false);
  const [list, setList] = useState(false);
  const [exportSheet, setExportSheet] = useState(false);
  // What the panel after an export offers to send. It keeps its words while it slides away.
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedExport, setSavedExport] = useState<{ title: string; detail: string; uris: string[] } | null>(null);
  // 'edit' edits the open script, 'new' pastes a new one.
  const [editor, setEditor] = useState<'edit' | 'new' | null>(() => (lib.scripts.length === 0 ? 'new' : null));
  // The words of the current scene are being changed in the card.
  const [editingScene, setEditingScene] = useState(false);
  // The card is empty, for a new version of the scene (src/pro.ts): turns the typed words into the changed scene.
  const [writing, setWriting] = useState<((text: string) => Scene) | null>(null);
  const closeCard = () => {
    setEditingScene(false);
    setWriting(null);
  };
  const [recording, setRecordingState] = useState(false);
  // The same, readable from callbacks that captured an older render (alert buttons, the countdown).
  const isRecording = useRef(false);
  const setRecording = (v: boolean) => {
    isRecording.current = v;
    setRecordingState(v);
  };
  // Seconds left in the 3-2-1 before recording, or null when no countdown is running.
  const [count, setCount] = useState<number | null>(null);
  // What opens once a sheet has slid away (iOS), so nothing can record meanwhile. The camera pauses only for
  // the editor.
  const [handoff, setHandoff] = useState<'editor' | 'export' | null>(null);
  const [elapsed, setElapsed] = useState(0);
  // Starts with the take that was still under review when the app was closed, if there is one.
  const [pending, setPending] = useState<Pending | null>(() => {
    const w = lib.waiting;
    return w ? { path: clipUri(w.clip), scene: w.scene, duration: w.duration, clip: w.clip, trim: w.trim } : null;
  });
  const [busy, setBusy] = useState<string | null>(null);
  const recorder = useRef<Recorder | null>(null);
  // iPhone: Control Center, notifications and some system alerts make the app 'inactive' while it is still
  // on screen. That must not end a take; only leaving the app does.
  const cameraOn = appActive || (recording && appState === 'inactive');
  const camera = useRef<CameraRef>(null);
  // The camera forgets zoom and brightness when it pauses (editor, playback, app in background) on Android,
  // and the props don't change, so nothing re-sends them. Re-apply them every time it starts.
  const reapply = useRef({ zoom: 1, exposure: 0, canExpose: false });
  // "Same look in every scene": the saved look for this camera (or null), what it can lock, and which cameras
  // Cuecard locked. iPhone keeps a lock on the camera itself, even after switching away and back.
  const lookNow = useRef<{ look: Look | null; locks: Locks; camera: 'front' | 'back'; fps: number }>({
    look: null,
    locks: { exposure: false, whiteBalance: false, focus: false },
    camera: 'front',
    fps: 30,
  });
  const lockedCameras = useRef(new Set<string>());
  // Playback: the take just recorded (pending), or a kept take the user chose to watch.
  const [watching, setWatching] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const playUri = pending ? fileUri(pending.path) : watching ? clipUri(watching) : null;
  useEffect(() => setMuted(true), [playUri]);
  // The take on screen is being trimmed.
  const [trimming, setTrimming] = useState(false);
  // The add-on's panel (src/pro.ts) is open under the take, and its size.
  const [finishing, setFinishing] = useState(false);
  const [panel, setPanel] = useState({ width: 0, height: 0 });

  // Counts up to replace a stuck recorder with a new one. Not useVideoOutput: it can't be told to start over.
  const [outputRound, setOutputRound] = useState(0);
  const videoOutput = useMemo(
    () =>
      VisionCamera.createVideoOutput({
        targetResolution: settings.resolution === '4K' ? CommonResolutions.UHD_16_9 : CommonResolutions.FHD_16_9,
        enableAudio: micGranted,
        fileType: 'mp4',
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.resolution, micGranted, outputRound],
  );

  // What the camera really records, for the notes in Settings.
  const [capture, setCapture] = useState<Capture>({});
  useEffect(() => {
    if (!sheet) return;
    // The camera has no event for its picture size and needs a moment after a change, so look while the sheet is open.
    const look = () => {
      const size = videoOutput.currentResolution;
      setCapture((was) =>
        was.size?.width === size?.width && was.size?.height === size?.height ? was : { ...was, size },
      );
    };
    look();
    const t = setInterval(look, 500);
    return () => clearInterval(t);
  }, [sheet, videoOutput]);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    setElapsed(0);
    const t = setInterval(() => setElapsed((Date.now() - started) / 1000), 250);
    return () => clearInterval(t);
  }, [recording]);

  /** Changes the open script. */
  const update = useCallback(
    (patch: Partial<Pick<Script, 'title' | 'scenes' | 'current' | 'textSize' | 'look'>>) =>
      setLib((l) => ({
        ...l,
        // Only new words or takes count as an edit for the newest-first list, not moving between scenes.
        scripts: l.scripts.map((s) =>
          s.id === l.active
            ? { ...s, ...patch, updated: patch.scenes || patch.title !== undefined ? Date.now() : s.updated }
            : s,
        ),
      })),
    [],
  );

  // When the current recording started, for the take's length.
  const startedAt = useRef(0);
  const takeLength = () => Math.max(0, (leftAt.current || Date.now()) - startedAt.current) / 1000;
  // A double tap or a bouncy remote, or a press while a start is in flight (recording is not true
  // yet), must not start a second recorder.
  const starting = useRef(false);
  // The same, for the screen: locks the scene buttons from the first tap, so the take can't land on another scene.
  const [arming, setArming] = useState(false);
  const setStarting = (v: boolean) => {
    starting.current = v;
    setArming(v);
  };
  // `recording` stays true until the file is finished, so a second press would call stop twice
  // (Android throws "Not currently recording!"). Cleared when the next recording starts.
  const stopping = useRef(false);
  // The user pressed stop. A stop that lands right after the start leaves no footage and the camera
  // reports an error (Android: ERROR_NO_VALID_DATA); that's not worth an alert.
  const userStopped = useRef(false);
  // A low-storage alert is showing: ignore more presses until it's answered.
  const askingStorage = useRef(false);

  /** Puts a finished take up for review, stored first so closing the app does not lose it. */
  const review = (path: string, scene: number) => {
    const duration = takeLength();
    setStarting(false);
    setRecording(false);
    try {
      const clip = keepTake(path, scene, scenes[scene].takes + 1);
      setPending({ path: clipUri(clip), scene, duration, clip });
      setLib((l) => ({ ...l, waiting: { clip, script: l.active, scene, duration } }));
    } catch {
      // Still where the camera left it: Keep tries the move again and reports it.
      setPending({ path, scene, duration });
    }
  };

  /**
   * Puts the saved look on the camera, or lets the camera adjust by itself again where Cuecard had locked it.
   * Each call checks what the camera can lock: locking focus on a fixed-focus camera crashes on iPhone.
   */
  const applyLook = async (c: CameraController | undefined) => {
    if (!c) return;
    const { look, locks: can, camera: cam, fps } = lookNow.current;
    if (c.device.position !== cam) return;
    try {
      if (look) {
        const fit = fitLook(look, {
          minDuration: c.minExposureDuration,
          maxDuration: longestExposure(c.maxExposureDuration, fps),
          minISO: c.minISO,
          maxISO: c.maxISO,
          maxGain: c.device.maxWhiteBalanceGain,
        });
        lockedCameras.current.add(cam);
        if (can.exposure) await c.setExposureLocked(fit.duration, fit.iso);
        if (can.whiteBalance) await c.setWhiteBalanceLocked(fit.gains);
        if (can.focus && fit.lens !== undefined) await c.setFocusLocked(fit.lens);
      } else if (lockedCameras.current.has(cam)) {
        lockedCameras.current.delete(cam);
        await c.resetFocus();
      }
    } catch (e) {
      console.warn('Cuecard: look', (e as Error).message);
    }
  };

  /** Locks what the camera shows now and saves it with the script, for its other scenes. */
  const takeLook = async () => {
    const c = camera.current?.controller;
    if (!c || c.device.position !== position) return;
    try {
      await Promise.all([
        locks.exposure ? c.lockCurrentExposure() : null,
        locks.whiteBalance ? c.lockCurrentWhiteBalance() : null,
        locks.focus ? c.lockCurrentFocus() : null,
      ]);
      lockedCameras.current.add(position);
      const g = c.whiteBalanceGains;
      update({
        look: {
          camera: position,
          duration: c.exposureDuration,
          iso: c.iso,
          gains: { redGain: g.redGain, greenGain: g.greenGain, blueGain: g.blueGain },
          ...(locks.focus ? { lens: c.lensPosition } : {}),
        },
      });
    } catch (e) {
      // The take still records, just without a locked look.
      console.warn('Cuecard: lock look', (e as Error).message);
    }
  };

  const startRecording = async () => {
    if (starting.current || isRecording.current) return;
    setStarting(true);
    try {
      if (shouldTakeLook(settings.sameLook, script?.look, position, locks)) await takeLook();
      // Before the recorder exists, so the buzz is not in the take.
      Vibration.vibrate(40);
      userStopped.current = false;
      const rec = await videoOutput.createRecorder({});
      recorder.current = rec;
      const scene = current;
      // Set before the await too, in case the recorder reports an error before it returns.
      startedAt.current = Date.now();
      leftAt.current = 0;
      let gaveUp = false;
      const started = rec.startRecording(
        (path) => (gaveUp ? deletePath(path) : review(path, scene)),
        (e) => {
          if (gaveUp) return;
          setRecording(false);
          // A full disk or interruption arrives as an error: keep whatever was captured.
          const path = rec.filePath;
          if (hasFootage(path)) {
            review(path, scene);
            Alert.alert('Recording stopped early', `${e.message}\n\nWhat was captured is kept. Keep it or retake.`);
          } else if (!userStopped.current) {
            Alert.alert('Recording stopped', e.message);
          }
        },
      );
      if (!(await startedInTime(started))) {
        gaveUp = true;
        recorder.current = null;
        // Drop it now, and again if it starts after all.
        const cancel = async () => {
          try {
            await rec.cancelRecording();
          } catch {
            // It never started: nothing to drop.
          }
        };
        cancel();
        started.then(cancel, () => {});
        setOutputRound((n) => n + 1);
        Alert.alert('Recording did not start', 'Cuecard restarted the camera. Tap record to try again.');
        return;
      }
      startedAt.current = Date.now();
      stopping.current = false;
      setRecording(true);
    } catch (e) {
      Alert.alert('Could not start recording', (e as Error).message);
    } finally {
      setStarting(false);
    }
  };

  /** The record button: checks storage, then counts down (if set) or starts. A press while counting cancels. */
  const beginRecording = () => {
    if (count !== null) return setCount(null);
    if (starting.current || isRecording.current || askingStorage.current) return;
    let free: number | undefined;
    try {
      free = Paths.availableDiskSpace;
    } catch {
      // Unknown free space: record without the warning rather than block.
    }
    const fps = settings.fps === 60 && maxFps >= 60 ? 60 : 30;
    const warning = typeof free === 'number' ? lowStorageWarning(free, settings.resolution, fps) : null;
    const go = () => (settings.countdown > 0 ? setCount(settings.countdown) : startRecording());
    if (!warning) return go();
    askingStorage.current = true;
    const done = () => {
      askingStorage.current = false;
    };
    Alert.alert(
      'Low storage',
      warning,
      [
        { text: 'Cancel', style: 'cancel', onPress: done },
        {
          text: 'Record anyway',
          onPress: () => {
            done();
            go();
          },
        },
      ],
      // Android: tapping outside or Back closes the alert without a button.
      { cancelable: true, onDismiss: done },
    );
  };

  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      setCount(null);
      // Only start if the camera screen is still live and nothing else took over meanwhile.
      if (!isRecording.current && appActive && !editor && !editingScene && !list && !handoff && !sheet && !exportSheet && !savedOpen && !pending && !watching && busy === null) {
        startRecording();
      }
      return;
    }
    const t = setTimeout(() => setCount((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
    // startRecording is fresh on every render; only the count drives this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  // Leaving the app stops a countdown.
  useEffect(() => {
    if (!appActive) setCount(null);
  }, [appActive]);

  const stopRecording = async () => {
    if (stopping.current) return;
    stopping.current = true;
    userStopped.current = true;
    try {
      await recorder.current?.stopRecording();
      Vibration.vibrate(40);
    } catch (e) {
      stopping.current = false;
      Alert.alert('Could not stop recording', (e as Error).message);
    }
  };

  const clearPending = () => {
    setPending(null);
    setLib((l) => ({ ...l, waiting: undefined }));
  };

  const replaceScene = (index: number, scene: Scene) => scenes.map((s, i) => (i === index ? scene : s));

  /** Saves the take, replacing any earlier one, and moves on to the next scene. */
  const keep = () => {
    if (!pending) return;
    const s = scenes[pending.scene];
    let name: string;
    try {
      name = pending.clip ?? keepTake(pending.path, pending.scene, s.takes + 1);
    } catch (e) {
      // The new take is still at pending.path and the old one is untouched: nothing is lost.
      Alert.alert('Could not save this take', (e as Error).message);
      return;
    }
    saver.discard(s.clip); // deleted only once the new take is saved in its place
    const kept = { ...s, clip: name, takes: s.takes + 1, duration: pending.duration, trim: pending.trim };
    const version = pro?.versions?.next(kept)?.scene;
    const next = replaceScene(pending.scene, version ?? kept);
    clearPending();
    update({ scenes: next, current: version ? pending.scene : Math.min(pending.scene + 1, scenes.length - 1) });
    setSaved(
      !version && recordedCount(next) === next.length && pending.scene === scenes.length - 1
        ? `All ${scenes.length} scenes saved · tap ⤓ to export`
        : `Scene ${pending.scene + 1} saved`,
    );
  };

  const retake = () => {
    if (pending?.clip) saver.discard(pending.clip);
    else if (pending) deletePath(pending.path);
    clearPending();
  };

  /** Stores which part of the take on screen to use. Its file stays whole, so the trim can change later. */
  const saveTrim = (trim: Trim | undefined) => {
    if (pending) {
      setPending({ ...pending, trim });
      setLib((l) => (l.waiting ? { ...l, waiting: { ...l.waiting, trim } } : l));
    } else {
      update({ scenes: scenes.map((s, i) => (i === current ? { ...s, trim } : s)) });
    }
    setTrimming(false);
  };

  const applyScript = (title: string, texts: string[]) => {
    if (editor === 'new' || !script) {
      const id = newId();
      const fresh: Script = {
        id,
        title,
        scenes: texts.map((text) => ({ text, takes: 0 })),
        current: 0,
        textSize: script?.textSize ?? scriptSize.default,
        updated: Date.now(),
      };
      setLib((l) => ({ ...l, active: id, scripts: [...l.scripts, fresh] }));
      setEditor(null);
      return;
    }
    const { scenes: nextScenes, dropped, lost } = planScript(scenes, texts);
    const apply = () => {
      dropped.forEach(saver.discard);
      update({ title, scenes: nextScenes, current: Math.min(current, nextScenes.length - 1) });
      setEditor(null);
    };
    if (dropped.length === 0 && lost === 0) return apply();
    const takes = `${dropped.length} recorded ${dropped.length === 1 ? 'take' : 'takes'}`;
    const versions = `${lost} other ${lost === 1 ? 'version' : 'versions'} of a scene`;
    Alert.alert(
      `${[dropped.length && takes, lost && versions].filter(Boolean).join(' and ')} will be removed`,
      dropped.length
        ? 'Scenes whose words changed, or that were removed, lose their takes. Unchanged scenes keep theirs.'
        : 'They belong to a scene that is not in the new script.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove and use script', style: 'destructive', onPress: apply },
      ],
    );
  };

  // The question below is showing: a second tap on Save must not ask twice.
  const askingTake = useRef(false);
  /** Saves the words typed in the card. A take of the old words is kept or removed, as the user says. */
  const saveSceneWords = (text: string) => {
    if (writing) {
      update({ scenes: replaceScene(current, writing(text)) });
      closeCard();
      return;
    }
    const { text: before, clip } = scenes[current];
    const apply = (keepIt: boolean) => {
      askingTake.current = false;
      if (!keepIt) saver.discard(clip);
      if (text !== before || !keepIt) update({ scenes: editScene(scenes, current, text, keepIt) });
      closeCard();
    };
    if (!clip || sameWords(text, before)) return apply(true);
    if (askingTake.current) return;
    askingTake.current = true;
    const stay = () => {
      askingTake.current = false;
    };
    const buttons: AlertButton[] = [
      { text: 'Keep take', isPreferred: true, onPress: () => apply(true) },
      { text: 'Remove take', style: 'destructive', onPress: () => apply(false) },
      { text: 'Cancel', style: 'cancel', onPress: stay },
    ];
    Alert.alert(
      `Scene ${current + 1} already has a take`,
      'You changed its words. Keep the take you recorded, or remove it and record again?',
      // Android lines them up from the left and expects the main choice last.
      Platform.OS === 'android' ? buttons.reverse() : buttons,
      { cancelable: true, onDismiss: stay },
    );
  };

  /** Deletes the open version of a scene that has others. */
  const deleteVersion = () => {
    const scene = scenes[current];
    const apply = () => {
      saver.discard(scene.clip);
      update({ scenes: replaceScene(current, pro!.versions!.remove(scene)) });
      closeCard();
    };
    if (!scene.clip) return apply();
    Alert.alert('Delete these words and their take?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: apply },
    ]);
  };

  const openScript = (id: string) => setLib((l) => ({ ...l, active: id }));
  // iOS can drop a modal that opens while another is still sliding away, so wait for the first to go.
  const afterSheetCloses = (fn: () => void) => setTimeout(fn, Platform.OS === 'ios' ? 450 : 0);

  const deleteScript = (id: string) => {
    const { lib: next, dropped } = removeScript(lib, id);
    dropped.forEach(saver.discard);
    setLib(next);
  };

  // Videos and clips a failed export already put in Photos, so trying again does not add them twice.
  const exported = useRef({ full: new Map<string, string>(), scene: new Map<string, string>(), clips: new Map<string, string>() });
  const videos = pro?.versions?.videos(scenes) ?? [scenes];
  const saveSheet = pro?.versions?.sheet(scenes, current) ?? { rows: exportRows(scenes, current), note: leftOutNote(scenes) };
  // Joined videos left behind when the app was closed during an export.
  useEffect(clearExports, []);
  // When the panel's share menu was last opened, or 0 when it wasn't.
  const menuOpened = useRef(0);
  const runExport = async (kind: ExportKind) => {
    // Only a choice that changes the videos: without one, or without the add-on, takes are saved as they are.
    const finish = pro?.changes(settings.finish) ? (settings.finish ?? '') : undefined;
    const toSave: Video[] =
      kind === 'full'
        ? videos.map((v) => takesOf(v, finish))
        : (kind === 'scene' ? takesOf([scenes[current]], finish) : singleTakes(videos, finish)).map((take) => [take]);
    if (!toSave[0]?.length) return;
    const already = exported.current[kind];
    // Android 9 and older only let an app pass on a gallery video it may read itself; everywhere else adding is enough.
    const addOnly = !(Platform.OS === 'android' && Platform.Version < 29);
    const perm = await requestPermissionsAsync(addOnly);
    if (!perm.granted) {
      Alert.alert('Photos access needed', 'Allow Cuecard to add to Photos in Settings.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    // The last export's files, which an app it was sent to may have been reading until now.
    clearExports();
    const input = ({ clip, trim }: Take) => ({ uri: clipUri(clip), ...trim });
    const join = (parts: Take[]) =>
      pro && finish !== undefined
        ? pro.make(parts.map((t) => ({ ...input(t), text: t.text ?? '' })), joinedOutputUri(), settings.finish)
        : ClipJoiner.join(parts.map(input), joinedOutputUri());
    // A trimmed or finished take is made into a new file first. A whole one is used as it is, but on iPhone, where our own file
    // is shared, as a copy: recording the scene again must not take the video from an app still reading it.
    const fileOf = async (take: Take) => {
      if (take.trim || take.finish !== undefined) return join([take]);
      return Platform.OS === 'ios' ? copyForExport(take.clip) : clipUri(take.clip);
    };
    // Saves a file and says where to share it from: Android's gallery copy, which outlives our file. On iPhone
    // Cuecard may only add to Photos, not read it, so our own file is shared.
    const toPhotos = async (file: string) => {
      const { id } = await Asset.create(file);
      return Platform.OS === 'android' ? id : file;
    };
    // One take is already the whole video: nothing to join.
    const make = (video: Video) => (video.length === 1 ? fileOf(video[0]) : join(video));
    try {
      // Before any work: this also locks the screen, so no take in use is replaced.
      const working = (i: number) => {
        if (kind === 'scene') setBusy(`Saving scene ${current + 1}…`);
        else if (kind === 'clips') setBusy('Saving clips…');
        else setBusy(toSave.length === 1 ? 'Making the full video…' : `Making video ${i + 1} of ${toSave.length}…`);
      };
      const uris = await saveVideos(
        toSave,
        already,
        async (video, i) => {
          working(i);
          return toPhotos(await make(video));
        },
        // The failed try's files are gone, so on iPhone a video it saved is made or copied again to share.
        async (video, was, i) => {
          if (Platform.OS === 'android') return was;
          working(i);
          return make(video);
        },
      );
      if (Platform.OS === 'android') clearExports();
      setBusy(null);
      menuOpened.current = 0;
      setSavedExport({ ...savedRow(saveSheet.rows, kind), uris });
      setSavedOpen(true);
    } catch (e) {
      clearExports();
      setBusy(null);
      const some = someSaved(toSave, already);
      const left = some
        ? `Some ${kind === 'clips' ? 'clips' : 'videos'} are already in Photos. Try again to save the rest.`
        : 'Your takes are still here. Try again.';
      Alert.alert('Export failed', `${(e as Error).message}\n\n${left}`);
    }
  };
  /** Opens the phone's share menu over the panel, which stays: the video can go to another app next. */
  const sendTo = async () => {
    // A double tap must not open two menus.
    if (!savedExport || Date.now() - menuOpened.current < 1000) return;
    menuOpened.current = Date.now();
    try {
      await ShareMenu.open(savedExport.uris);
    } catch (e) {
      Alert.alert('Could not open the share menu', `${(e as Error).message}\n\nThe video is in Photos. You can share it from there.`);
    }
  };
  const closeSaved = async () => {
    // On iPhone the tap that puts the share menu away lands on the panel too. It must only close the menu.
    if (Platform.OS === 'ios' && (await ShareMenu.isOpen())) return;
    setSavedOpen(false);
    // Once the menu was open, another app may still be reading: the next export or start clears up instead.
    if (menuOpened.current === 0) clearExports();
  };
  // One export at a time: the first one's clean-up would delete the second one's joined video.
  const exporting = useRef(false);
  const pickExport = (kind: ExportKind) => {
    if (exporting.current || !exportSheet) return;
    exporting.current = true;
    setExportSheet(false);
    setHandoff('export');
    // An alert that opens while the sheet slides away can be lost on iPhone.
    afterSheetCloses(async () => {
      setHandoff(null);
      try {
        await runExport(kind);
      } finally {
        exporting.current = false;
      }
    });
  };

  /** Opens the add-on's panel under the open scene's take, or the first one there is. */
  const openFinish = () => {
    if (exporting.current || !exportSheet) return;
    const inVideo = videos[0];
    const here = !!scenes[current].clip;
    const at = here ? current : inVideo.findIndex((s) => s.clip);
    const clip = (here ? scenes : inVideo)[at]?.clip;
    if (!clip) return;
    if (!here) update({ current: at, ...(clip !== scenes[at].clip && { scenes: replaceScene(at, inVideo[at]) }) });
    setFinishing(true);
    setWatching(clip);
    setExportSheet(false);
  };
  /** Back to the save sheet, which waits for the choice. */
  const closeFinish = () => {
    setWatching(null);
    setFinishing(false);
    setExportSheet(true);
  };

  // Pinch to zoom, without extra gesture libraries.
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const onTouchMove = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    if (t.length !== 2 || !device || playUri) return;
    const dist = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    if (!pinch.current) pinch.current = { dist, zoom };
    const z = pinch.current.zoom * (dist / pinch.current.dist);
    setZoom(Math.min(Math.min(device.maxZoom, neutralZoom * 10), Math.max(device.minZoom, z)));
  };

  reapply.current = { zoom, exposure, canExpose: exposureRange !== null };
  const lookHere = lookToApply(settings.sameLook, script?.look, position);
  lookNow.current = { look: lookHere, locks, camera: position, fps: capture.fps ?? settings.fps };
  // A locked camera ignores exposure bias, so while a look applies the brightness buttons change the saved
  // look too (and the camera is re-locked through lookKey below).
  const setExposure = (v: number) =>
    setLib((l) => {
      // From the stored value (as this camera shows it), so the setting and the look always move together.
      const was = Number.isFinite(l.settings.exposure) ? l.settings.exposure : 0;
      const stops = v - (exposureRange ? clampExposure(was, exposureRange, exposureStep(Platform.OS)) : 0);
      return {
        ...l,
        settings: { ...l.settings, exposure: v },
        scripts: lookHere
          ? l.scripts.map((sc) => (sc.id === l.active && sc.look ? { ...sc, look: brighten(sc.look, stops) } : sc))
          : l.scripts,
      };
    });
  // Switching the setting, Unlock, another script or the other camera: put the right look on now. After a
  // camera switch the controller can still be the old camera for a moment, so wait up to 2 s for the new one.
  // The frame rate is in it too: a shorter frame shortens a locked exposure, so the look is fitted again.
  const lookKey = `${position}:${device?.id}:${capture.fps ?? settings.fps}:${lookHere ? JSON.stringify(lookHere) : ''}`;
  useEffect(() => {
    // A take that just saved the look already locked the camera; setting it again while the recorder
    // starts can stop the take from finishing.
    if (isRecording.current || starting.current) return;
    let tries = 0;
    const t = setInterval(() => {
      const c = camera.current?.controller;
      if (c?.device.position === position || ++tries >= 10) {
        clearInterval(t);
        if (!isRecording.current && !starting.current) applyLook(c);
      }
    }, 200);
    return () => clearInterval(t);
    // applyLook reads the latest look from lookNow; the key is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey]);

  const zoomChips = device
    ? [
        device.minZoom < neutralZoom ? { label: '.5', z: device.minZoom } : null,
        { label: '1×', z: neutralZoom },
        device.maxZoom >= neutralZoom * 2 ? { label: '2', z: neutralZoom * 2 } : null,
      ].filter((c): c is { label: string; z: number } => c !== null)
    : [];

  // Volume buttons or a Bluetooth remote start and stop recording, only while the camera screen shows.
  useCaptureButtons(
    appActive && !editor && !editingScene && !list && !handoff && !sheet && !exportSheet && !savedOpen && !playUri && !pending && busy === null && scenes.length > 0 && !!device,
    () => (recording ? stopRecording() : beginRecording()),
  );

  const hasScenes = scenes.length > 0;
  const finishTake = finishing && watching && scenes[current] ? { uri: clipUri(watching), text: scenes[current].text, ...scenes[current].trim } : null;
  const Overlay = pro?.Overlay;
  const VersionsBar = hasScenes && !playUri && !editingScene && current === versionedScene(scenes) ? pro?.versions?.Bar : undefined;
  const cardLocked = () => starting.current || isRecording.current || askingStorage.current;
  const playFrame = trimming ? trimFrame(layout) : finishTake ? finishFrame(layout, W, H, safe, panel) : frame;
  // The add-on may need the part of the picture under the face.
  const floor = pro?.floor(settings.finish, landscape);
  const bandBottom = floor === undefined ? clearBottom : Math.min(clearBottom, frame.y + floor * frame.height);
  const anyRecorded = videos.some((v) => v.some((s) => s.clip));
  const locked = editingScene || savedOpen || arming || recording || count !== null || handoff !== null || pending !== null || watching !== null || busy !== null;
  const currentClip = scenes[current]?.clip;
  const nextVersion = pending && pro?.versions?.next({ ...scenes[pending.scene], clip: pending.path });
  const readSec = readingSeconds(scenes[current]?.text ?? '');
  const takeSec = currentClip ? takeSeconds(scenes[current]) : undefined;
  const dotStates = scenes.map((s, i) =>
    pending?.scene === i ? ('pending' as const) : clipsIn(s).length ? ('recorded' as const) : ('empty' as const),
  );
  const inside = frame.width - space(between ? 3 : 4);
  const cardWidth = Math.min(inside, landscape ? frame.width * 0.6 : 560);
  const dotsWidth = between ? inside : W - safe.left - safe.right - space(4);
  const showMicNotice = micOff && !recording && !playUri && !editingScene;
  const mm = Math.floor(elapsed / 60);
  const ss = Math.floor(elapsed % 60)
    .toString()
    .padStart(2, '0');

  return (
    <View style={styles.fill} onTouchMove={onTouchMove} onTouchEnd={() => (pinch.current = null)}>
      {device ? (
        <Camera
          ref={camera}
          onStarted={() => {
            const c = camera.current?.controller;
            const { zoom: z, exposure: x, canExpose } = reapply.current;
            c?.setZoom(z).catch(() => {});
            applyLook(c).finally(() => {
              if (canExpose) c?.setExposureBias(x).catch(() => {});
            });
          }}
          style={frameBox}
          isActive={cameraOn && !editor && !list && handoff !== 'editor' && !playUri}
          device={device}
          outputs={[videoOutput]}
          onSessionConfigSelected={(c) => setCapture((was) => ({ ...was, fps: c.selectedFPS }))}
          constraints={[{ fps: Math.min(settings.fps, maxFps || 30) }, { resolutionBias: videoOutput }]}
          zoom={zoom}
          exposure={exposureRange ? exposure : undefined}
          orientationSource="interface"
          // The box has the video's own shape, so a preview of another shape (4:3 on some Android cameras) is cropped like the take.
          resizeMode="cover"
          onError={(e) => {
            // Android (CameraX) cancels a zoom or brightness change made while the camera is paused or
            // still opening, or when a newer one replaces it, and reports it as an error. Harmless:
            // onStarted re-applies them.
            if (/camera is not active|cancelled (by another setExposure|due to another zoom)/i.test(e.message)) {
              console.warn('Cuecard:', e.message);
              return;
            }
            Alert.alert('Camera error', e.message);
          }}
        />
      ) : (
        <View style={[styles.fill, styles.center]}>
          <ActivityIndicator color={colors.text} />
        </View>
      )}

      {/* A black surround over the camera, with rounded inner corners where the video sits between the buttons: Android
          draws the camera in its own surface, which nothing can clip, and a 4:3 picture is wider than the box. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: frame.x - surround,
          top: frame.y - surround,
          width: frame.width + 2 * surround,
          height: frame.height + 2 * surround,
          borderWidth: surround,
          borderRadius: between ? surround + radius.video : 0,
          borderColor: colors.background,
        }}
      />

      {/* The video is smaller while trimming: hide the paused camera picture behind it. */}
      {trimming && between && <View style={[frameBox, { backgroundColor: colors.background }]} />}
      {finishTake && <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />}
      {playUri ? (
        <TakePlayer
          key={playUri}
          uri={playUri}
          frame={playFrame}
          corner={between || finishTake ? radius.video : 0}
          muted={muted}
          onToggleSound={() => setMuted((m) => !m)}
          trim={pending ? pending.trim : scenes[current]?.trim}
          trimming={trimming}
          landscape={landscape}
          trimEdge={edge}
          trimBottom={buttonBottom}
          onTrimCancel={() => setTrimming(false)}
          onTrimSave={saveTrim}
          over={Overlay && finishTake ? (player) => <Overlay player={player} take={finishTake} finish={settings.finish} frame={playFrame} /> : undefined}
        />
      ) : (
        <Guides
          frame={frame}
          insets={insetsFor(settings.guide, landscape)}
          band={settings.faceBand ? faceBand(frame, clearTop, bandBottom, landscape, insetsFor(settings.guide, false) ?? insetsFor('all-portrait', false)!) : null}
          labelFloor={H - safe.bottom}
        />
      )}

      {count !== null && count > 0 && (
        <View style={[between ? frameBox : StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Text style={styles.countdown} accessibilityLiveRegion="assertive" maxFontSizeMultiplier={1}>
            {count}
          </Text>
        </View>
      )}

      {/* Top: scene header and the cue card, right under the lens. */}
      <View
        style={[styles.top, { paddingTop: safe.top + (between ? 0 : space(0.5)), paddingLeft: safe.left, paddingRight: safe.right }]}
        // The face band stays put while the card is taller for typing.
        onLayout={(e) => !editingScene && setClearTop(e.nativeEvent.layout.height)}
      >
        {/* A soft dark fade behind the status bar and header, so they read over a bright picture. */}
        {!between && <View pointerEvents="none" style={[styles.headerFade, { height: safe.top + space(0.5) + touch + space(2) }]} />}
        <View style={[styles.headerRow, between && { height: HEADER, marginBottom: space(1), paddingHorizontal: edge - ICON_PAD }]}>
          <View style={between && [styles.headerSide, styles.headerLeft]}>
            <IconButton label="Scripts" glyph="☰" disabled={locked} onPress={() => setList(true)} />
          </View>
          <View style={[styles.sceneNav, between && styles.sceneNavCentred]}>
            <IconButton
              label="Previous scene"
              glyph="‹"
              disabled={locked || current === 0}
              onPress={() => update({ current: current - 1 })}
            />
            <Text
              style={[styles.sceneLabel, between && styles.sceneLabelCentred]}
              numberOfLines={between ? 1 : undefined}
              adjustsFontSizeToFit={between}
              accessibilityLabel={sceneHeaderLabel(current, scenes.length, recordedCount(scenes))}>
              {hasScenes ? `Scene ${current + 1} of ${scenes.length}` : 'No script'}
            </Text>
            <IconButton
              label="Next scene"
              glyph="›"
              disabled={locked || current >= scenes.length - 1}
              onPress={() => update({ current: current + 1 })}
            />
          </View>
          <View style={[styles.headerRight, between && styles.headerSide]}>
            <IconButton label="Export to Photos" glyph="⤓" disabled={locked || !anyRecorded} onPress={() => setExportSheet(true)} />
            <IconButton label="Settings" glyph="⚙︎" disabled={editingScene || trimming || finishing || arming || recording || count !== null || handoff !== null} onPress={() => setSheet(true)} />
          </View>
        </View>
        {playUri ? null : hasScenes && editingScene ? (
          <SceneEditor
            scene={current}
            initial={writing ? '' : scenes[current].text}
            size={script?.textSize ?? scriptSize.default}
            width={cardWidth}
            floor={clearBottom}
            onCancel={closeCard}
            onSave={saveSceneWords}
            onDelete={pro?.versions && !writing && scenes[current].others ? deleteVersion : undefined}
          />
        ) : hasScenes ? (
          <ScriptCard
            // A new card per scene and version, so each one opens at its first line, not where the last one was scrolled to.
            key={`${script?.id}-${current}-${scenes[current].at ?? 0}`}
            index={current}
            total={scenes.length}
            text={scenes[current].text}
            size={script?.textSize ?? scriptSize.default}
            mirror={settings.mirrorText}
            width={cardWidth}
            // A landscape phone is short: a full card with something under it would run into the controls.
            lines={landscape ? [4, 2, 1][+showMicNotice + +!!VersionsBar] : 4}
            atLeast={landscape ? 1 : 3}
            // A tap in the same moment as the record button must not cover a take that is starting.
            onEdit={() => !cardLocked() && setEditingScene(true)}
            disabled={locked}
          />
        ) : (
          <Pressable
            style={[styles.emptyCard, { width: cardWidth }]}
            onPress={() => setEditor(script ? 'edit' : 'new')}
            accessibilityRole="button"
          >
            <Text style={styles.emptyTitle}>Paste script</Text>
            <Text style={styles.emptyText}>Start each scene with “Scene 1”, “Scene 2”…</Text>
          </Pressable>
        )}
        {VersionsBar && (
          <VersionsBar
            scene={scenes[current]}
            width={cardWidth}
            disabled={locked}
            // Like the card: not in the moment a take is starting.
            onChange={(scene) => !cardLocked() && update({ scenes: replaceScene(current, scene) })}
            onWrite={(save) => {
              if (cardLocked()) return;
              setWriting(() => save);
              setEditingScene(true);
            }}
          />
        )}
        {showMicNotice && <MicNotice width={cardWidth} />}
      </View>

      {/* Bottom: record flow. The trim box takes its place while trimming. */}
      <View
        style={[styles.bottom, { paddingBottom: buttonBottom, paddingLeft: safe.left, paddingRight: safe.right }, (trimming || finishing) && styles.hidden]}
        onLayout={(e) => !trimming && !finishing && setClearBottom(e.nativeEvent.layout.y)}
      >
        {/* Fixed-height slot so the timer or toast never moves the controls (and the face band edge). */}
        <View style={[styles.statusSlot, between && { justifyContent: 'flex-end' }]}>
          {recording && (
            <View style={styles.timer} accessibilityLabel={`Recording ${mm} minutes ${ss} seconds`}>
              <View style={styles.timerDot} />
              <Text style={styles.timerText} maxFontSizeMultiplier={1.2}>
                {mm}:{ss}
                {readSec > 0 && <Text style={styles.timerGoal}> / ~{formatDuration(readSec)}</Text>}
              </Text>
            </View>
          )}
          {playUri && (
            <Pressable
              style={styles.toast}
              onPress={() => setMuted((m) => !m)}
              accessibilityRole="button"
              accessibilityLabel={muted ? 'Turn sound on' : 'Mute'}
            >
              <Text style={styles.soundText} maxFontSizeMultiplier={1.2}>
                {muted ? 'Muted · tap the video for sound' : 'Sound on · tap to mute'}
              </Text>
            </Pressable>
          )}
          {!saved && !playUri && !recording && readSec > 0 && !(landscape && showMicNotice) && (
            <View style={styles.toast}>
              <Text style={styles.info} maxFontSizeMultiplier={1.2}>
                ~{formatDuration(readSec)} to read{takeSec ? ` · take ${formatDuration(takeSec)}` : ''}
              </Text>
            </View>
          )}
          {saved && !playUri && !recording && (
            <View style={styles.toast} accessibilityLiveRegion="polite">
              <Text style={styles.toastText} maxFontSizeMultiplier={1.2}>✓ {saved}</Text>
            </View>
          )}
        </View>
        {hasScenes && (
          <SceneDots states={dotStates} kept={scenes.map((s) => clipsIn(s).length > 0)} current={current} width={dotsWidth} disabled={locked} onPick={(i) => update({ current: i })} />
        )}
        {pending ? (
          <View style={[styles.reviewRow, { marginTop: buttonGap }]}>
            <Pill beside={between} label="Retake" a11y="Delete this take and record again" onPress={retake} />
            <Pill beside={between} label="Trim" a11y="Trim this take" onPress={() => setTrimming(true)} />
            <Pill
              beside={between}
              label={nextVersion ? `Keep · ${nextVersion.label} ›` : pending.scene < scenes.length - 1 ? `Keep · Scene ${pending.scene + 2} ›` : 'Keep'}
              a11y="Save this take"
              active
              onPress={keep}
            />
          </View>
        ) : watching ? (
          <View style={[styles.reviewRow, { marginTop: buttonGap }]}>
            <Pill beside={between} label="Trim" a11y="Trim this take" onPress={() => setTrimming(true)} />
            <Pill beside={between} label="Done" a11y="Stop watching" active onPress={() => setWatching(null)} />
          </View>
        ) : (
          <View style={[styles.controlRow, { paddingHorizontal: edge, marginTop: buttonGap }]}>
            <View style={[styles.side, { justifyContent: 'flex-start' }]}>
              {zoomChips.map((c) => (
                <Pill
                  key={c.label}
                  label={c.label}
                  a11y={`Zoom ${c.label}`}
                  beside={between}
                  width={!landscape && zoomChips.length > 2 ? chip : undefined}
                  active={Math.abs(zoom - c.z) < 0.05}
                  onPress={() => setZoom(c.z)}
                />
              ))}
            </View>
            <RecordButton
              recording={recording}
              counting={count !== null}
              disabled={!hasScenes || !device || (editingScene && !recording) || busy !== null || handoff !== null}
              onPress={recording ? stopRecording : beginRecording}
            />
            <View style={[styles.side, { justifyContent: 'flex-end' }]}>
              {currentClip && !recording && (
                <IconButton
                  label={`Watch the saved take of scene ${current + 1}`}
                  glyph="▶︎"
                  round={between}
                  disabled={editingScene || arming || busy !== null || count !== null}
                  onPress={() => setWatching(currentClip)}
                />
              )}
              <IconButton
                label={position === 'front' ? 'Use back camera' : 'Use front camera'}
                glyph="⟲"
                round={between}
                disabled={editingScene || arming || recording || count !== null}
                onPress={() => setPosition(position === 'front' ? 'back' : 'front')}
              />
            </View>
          </View>
        )}
      </View>

      {pro && finishTake && (
        <pro.Panel
          take={finishTake}
          finish={settings.finish}
          landscape={landscape}
          onChange={(finish) => setLib((l) => ({ ...l, settings: { ...l.settings, finish } }))}
          onDone={closeFinish}
          onSize={setPanel}
        />
      )}

      {busy && (
        <View style={[StyleSheet.absoluteFill, styles.center, styles.busy]}>
          <ActivityIndicator color={colors.text} />
          <Text style={styles.emptyText}>{busy}</Text>
        </View>
      )}

      <SettingsSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        settings={settings}
        onChange={(s) =>
          setLib((l) => ({
            ...l,
            settings: s,
            // Turning it off forgets every saved look, so turning it on again starts fresh.
            scripts: s.sameLook ? l.scripts : l.scripts.map(({ look: _, ...rest }) => rest),
          }))
        }
        canLock={locks.exposure || locks.whiteBalance}
        canFocus={locks.focus}
        lookSaved={lookHere !== null}
        onUnlock={() => update({ look: undefined })}
        exposure={exposure}
        exposureRange={exposureRange}
        onExposure={setExposure}
        resolutionNote={resolutionNote(settings, maxFps, capture)}
        fpsNote={fpsNote(settings, maxFps, capture)}
        landscape={landscape}
        textSize={script ? script.textSize : null}
        onTextSize={(n) => update({ textSize: n })}
      />
      <ExportSheet
        visible={exportSheet}
        rows={saveSheet.rows}
        note={saveSheet.note}
        landscape={landscape}
        onClose={() => setExportSheet(false)}
        onPick={pickExport}
        finish={pro ? { ...pro.row(settings.finish), onPress: openFinish } : undefined}
      />
      <SavedSheet
        visible={savedOpen}
        title={savedExport?.title ?? ''}
        detail={savedExport?.detail ?? ''}
        landscape={landscape}
        onClose={closeSaved}
        onSend={sendTo}
      />
      <ScriptList
        visible={list}
        scripts={lib.scripts}
        active={lib.active}
        onClose={() => setList(false)}
        onOpen={(id) => {
          openScript(id);
          setList(false);
        }}
        onEdit={(id) => {
          openScript(id);
          setList(false);
          setHandoff('editor');
          afterSheetCloses(() => {
            setEditor('edit');
            setHandoff(null);
          });
        }}
        onNew={() => {
          setList(false);
          setHandoff('editor');
          afterSheetCloses(() => {
            setEditor('new');
            setHandoff(null);
          });
        }}
        onDelete={deleteScript}
        onDuplicate={(id) => setLib((l) => duplicateScript(l, id, newId(), Date.now()))}
      />
      <ScriptEditor
        visible={editor !== null}
        initial={editor === 'edit' ? scenes.map((s, i) => `Scene ${i + 1}\n${s.text}`).join('\n\n') : ''}
        initialTitle={editor === 'edit' ? (script?.title ?? '') : ''}
        hasRecordings={editor === 'edit' && anyRecorded}
        onCancel={() => setEditor(null)}
        onSave={applyScript}
      />
    </View>
  );
}

/** From the side of a 44 icon button to its symbol, so the header's symbols line up with the video's edge. */
const ICON_PAD = Platform.OS === 'ios' ? 15 : 12;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, gap: space(1) },
  headerFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundImage: `linear-gradient(to bottom, ${colors.scrim}, rgba(0,0,0,0))`,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(1) },
  sceneNav: { flexDirection: 'row', alignItems: 'center' },
  // Equal sides keep the scene label in the middle of the screen; large text shrinks to fit between them.
  headerSide: { flexDirection: 'row', flexGrow: 1, flexShrink: 0, flexBasis: 2 * touch },
  // Under 356 wide this side gives way first, so the arrows never reach Export.
  headerLeft: { flexShrink: 100, minWidth: touch },
  sceneNavCentred: { flexShrink: 1 },
  sceneLabelCentred: { minWidth: 84, flexShrink: 1 },
  sceneLabel: { ...type.header, color: colors.text, minWidth: 96, textAlign: 'center' },
  headerRight: { flexDirection: 'row', justifyContent: 'flex-end' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, gap: space(1.5), alignItems: 'center' },
  hidden: { display: 'none' },
  controlRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  side: { flex: 1, flexDirection: 'row', gap: space(0.5), alignItems: 'center' },
  reviewRow: { flexDirection: 'row', gap: space(1), minHeight: 72, alignItems: 'center' },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: space(1.5),
    paddingVertical: 4,
  },
  statusSlot: { height: 28, justifyContent: 'center', alignItems: 'center' },
  toast: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: space(1.5),
    paddingVertical: 4,
  },
  toastText: { ...type.label, color: colors.success },
  soundText: { ...type.label, color: colors.text },
  timerDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.record },
  timerText: { ...type.timer, color: colors.record },
  timerGoal: { color: colors.textSecondary },
  info: { ...type.label, color: colors.textSecondary },
  emptyCard: {
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space(2),
    gap: 4,
  },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  emptyText: { ...type.label, color: colors.textSecondary, textAlign: 'center' },
  busy: { backgroundColor: 'rgba(0,0,0,0.6)', gap: space(1) },
  countdown: {
    fontSize: 120,
    fontWeight: '700',
    color: colors.text,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 12,
    fontVariant: ['tabular-nums'],
  },
});
