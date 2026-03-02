'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { EventBus } from '@/lib/eventBus';
import { computeSelectorPool } from '@/lib/classroomToolsLogic';
import { createInitialState } from '@/lib/mockData';
import { sleep } from '@/lib/time';
import { DashboardEventMap, DashboardEventTypes, DashboardMockState, ToolType } from '@/lib/types';

const NOISE_WHITE_BUFFER_SECONDS = 2;

type ManagedNode = AudioNode & Partial<Pick<AudioScheduledSourceNode, 'stop'>>;

interface AtmosphereAudioRefs {
  context: AudioContext | null;
  outputGain: GainNode | null;
  activeNodes: ManagedNode[];
}

interface NoiseAudioRefs {
  context: AudioContext | null;
  stream: MediaStream | null;
  analyser: AnalyserNode | null;
  source: MediaStreamAudioSourceNode | null;
  rafId: number | null;
  heartbeatId: number | null;
}

const noiseBufferCache: Record<string, AudioBuffer> = {};

export function useDashboardMockState() {
  const [state, setState] = useState<DashboardMockState>(() => {
    const initial = createInitialState();
    initial.tools.selector.pool = computeSelectorPool(initial.students, initial.tools.selector.cyclePickedIds);
    return initial;
  });
  const stateRef = useRef(state);
  const eventBusRef = useRef(new EventBus<DashboardEventMap>());

  const [selectorDisplayText, setSelectorDisplayText] = useState('Pick a student to begin');
  const [selectorAnimating, setSelectorAnimating] = useState(false);
  const [selectorHighlightStudentId, setSelectorHighlightStudentId] = useState<string | null>(null);
  const selectorAnimationTokenRef = useRef(0);
  const selectorTimeoutsRef = useRef<number[]>([]);
  const reducedMotionQueryRef = useRef<MediaQueryList | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const atmosphereRef = useRef<AtmosphereAudioRefs>({
    context: null,
    outputGain: null,
    activeNodes: []
  });

  const noiseRef = useRef<NoiseAudioRefs>({
    context: null,
    stream: null,
    analyser: null,
    source: null,
    rafId: null,
    heartbeatId: null
  });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionQueryRef.current = mediaQuery;
    setPrefersReducedMotion(mediaQuery.matches);

    const onChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', onChange);

    return () => {
      mediaQuery.removeEventListener('change', onChange);
      reducedMotionQueryRef.current = null;
    };
  }, []);

  const clearSelectorTimeouts = useCallback(() => {
    selectorTimeoutsRef.current.forEach((timeoutId) => {
      window.clearTimeout(timeoutId);
    });
    selectorTimeoutsRef.current = [];
  }, []);

  const pushSelectorTimeout = useCallback((callback: () => void, delayMs: number) => {
    const timeoutId = window.setTimeout(() => {
      callback();
      selectorTimeoutsRef.current = selectorTimeoutsRef.current.filter((id) => id !== timeoutId);
    }, delayMs);
    selectorTimeoutsRef.current.push(timeoutId);
  }, []);

  const cancelSelectorAnimations = useCallback(() => {
    selectorAnimationTokenRef.current += 1;
    clearSelectorTimeouts();
    setSelectorAnimating(false);
    setState((prev) => {
      if (!prev.tools.selector.isPicking) {
        return prev;
      }

      return {
        ...prev,
        tools: {
          ...prev.tools,
          selector: {
            ...prev.tools.selector,
            isPicking: false
          }
        }
      };
    });
  }, [clearSelectorTimeouts]);

  const stopAtmosphereNodes = useCallback(() => {
    const current = atmosphereRef.current;
    current.activeNodes.forEach((node) => {
      try {
        node.stop?.();
      } catch {
        // Ignore stop calls for nodes that already ended.
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors for already disposed nodes.
      }
    });
    current.activeNodes = [];
  }, []);

  const ensureAtmosphereContext = useCallback(async () => {
    if (typeof window === 'undefined') {
      return null;
    }

    const current = atmosphereRef.current;
    if (!current.context) {
      const context = new window.AudioContext();
      const outputGain = context.createGain();
      outputGain.connect(context.destination);
      atmosphereRef.current = {
        context,
        outputGain,
        activeNodes: []
      };
    }

    if (atmosphereRef.current.context?.state === 'suspended') {
      await atmosphereRef.current.context.resume();
    }

    return atmosphereRef.current;
  }, []);

  const createNoiseBuffer = useCallback((context: AudioContext, tone: 'white' | 'brown') => {
    const cacheKey = `${tone}-${context.sampleRate}`;
    if (noiseBufferCache[cacheKey]) {
      return noiseBufferCache[cacheKey];
    }

    const frameCount = context.sampleRate * NOISE_WHITE_BUFFER_SECONDS;
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const channel = buffer.getChannelData(0);

    if (tone === 'brown') {
      let last = 0;
      for (let i = 0; i < frameCount; i += 1) {
        const random = Math.random() * 2 - 1;
        last = (last + 0.02 * random) / 1.02;
        channel[i] = last * 3.4;
      }
    } else {
      for (let i = 0; i < frameCount; i += 1) {
        channel[i] = Math.random() * 2 - 1;
      }
    }

    noiseBufferCache[cacheKey] = buffer;
    return buffer;
  }, []);

  const playAtmosphereWithPreset = useCallback(
    async (preset: DashboardMockState['tools']['atmosphere']['preset'], volume: number) => {
      const audio = await ensureAtmosphereContext();
      if (!audio?.context || !audio.outputGain) {
        return;
      }

      stopAtmosphereNodes();
      audio.outputGain.gain.value = volume;

      if (preset === 'library-hum') {
        const low = audio.context.createOscillator();
        const high = audio.context.createOscillator();
        const lowGain = audio.context.createGain();
        const highGain = audio.context.createGain();

        low.type = 'sine';
        high.type = 'triangle';
        low.frequency.value = 124;
        high.frequency.value = 248;
        lowGain.gain.value = 0.04;
        highGain.gain.value = 0.02;

        low.connect(lowGain).connect(audio.outputGain);
        high.connect(highGain).connect(audio.outputGain);
        low.start();
        high.start();

        audio.activeNodes.push(low, high, lowGain, highGain);
      } else {
        const source = audio.context.createBufferSource();
        const filter = audio.context.createBiquadFilter();
        const postGain = audio.context.createGain();

        if (preset === 'brown-noise') {
          source.buffer = createNoiseBuffer(audio.context, 'brown');
          filter.type = 'lowpass';
          filter.frequency.value = 360;
          postGain.gain.value = 0.32;
        } else {
          source.buffer = createNoiseBuffer(audio.context, 'white');
          filter.type = 'bandpass';
          filter.frequency.value = 920;
          filter.Q.value = 0.8;
          postGain.gain.value = 0.25;
        }

        source.loop = true;
        source.connect(filter).connect(postGain).connect(audio.outputGain);
        source.start();

        audio.activeNodes.push(source, filter, postGain);
      }
    },
    [createNoiseBuffer, ensureAtmosphereContext, stopAtmosphereNodes]
  );

  const stopAtmosphere = useCallback(() => {
    stopAtmosphereNodes();
    setState((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        atmosphere: {
          ...prev.tools.atmosphere,
          isPlaying: false
        }
      }
    }));
  }, [stopAtmosphereNodes]);

  const playChime = useCallback(() => {
    const context = atmosphereRef.current.context;
    if (!context) {
      return;
    }

    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.25);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain).connect(context.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }, []);

  const stopNoiseMeter = useCallback(() => {
    const current = noiseRef.current;

    if (current.rafId) {
      window.cancelAnimationFrame(current.rafId);
      current.rafId = null;
    }

    if (current.heartbeatId) {
      window.clearInterval(current.heartbeatId);
      current.heartbeatId = null;
    }

    if (current.source) {
      try {
        current.source.disconnect();
      } catch {
        // Ignore disconnect failures for closed context.
      }
      current.source = null;
    }

    if (current.stream) {
      current.stream.getTracks().forEach((track) => track.stop());
      current.stream = null;
    }

    if (current.context) {
      void current.context.close();
      current.context = null;
    }

    current.analyser = null;

    setState((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        noise: {
          ...prev.tools.noise,
          running: false,
          level: 0
        }
      }
    }));
  }, []);

  const emitToolActivity = useCallback((toolType: ToolType, eventType: string) => {
    const current = stateRef.current;
    eventBusRef.current.emit(DashboardEventTypes.TOOL_ACTIVITY, {
      toolType,
      eventType,
      at: Date.now(),
      classId: current.classContext.id
    });
  }, []);

  useEffect(() => {
    const offTimerFinished = eventBusRef.current.on(DashboardEventTypes.TIMER_FINISHED, ({ linkedAtmosphere }) => {
      if (linkedAtmosphere && stateRef.current.tools.atmosphere.isPlaying) {
        stopAtmosphere();
      }

      if (linkedAtmosphere && stateRef.current.tools.atmosphere.endChimeEnabled) {
        playChime();
      }
    });

    return () => {
      offTimerFinished();
    };
  }, [playChime, stopAtmosphere]);

  const setActiveTab = useCallback((tab: DashboardMockState['activeTab']) => {
    setState((prev) => ({ ...prev, activeTab: tab }));
  }, []);

  const setAtmospherePreset = useCallback(
    async (preset: DashboardMockState['tools']['atmosphere']['preset']) => {
      const current = stateRef.current.tools.atmosphere;
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          atmosphere: {
            ...prev.tools.atmosphere,
            preset
          }
        }
      }));

      if (current.isPlaying) {
        await playAtmosphereWithPreset(preset, current.volume);
      }

      emitToolActivity('atmosphere', 'preset_change');
    },
    [emitToolActivity, playAtmosphereWithPreset]
  );

  const toggleAtmosphere = useCallback(async () => {
    const current = stateRef.current.tools.atmosphere;

    if (current.isPlaying) {
      stopAtmosphere();
    } else {
      await playAtmosphereWithPreset(current.preset, current.volume);
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          atmosphere: {
            ...prev.tools.atmosphere,
            isPlaying: true
          }
        }
      }));
    }

    emitToolActivity('atmosphere', 'toggle_playback');
  }, [emitToolActivity, playAtmosphereWithPreset, stopAtmosphere]);

  const setAtmosphereVolume = useCallback(
    (volume: number) => {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          atmosphere: {
            ...prev.tools.atmosphere,
            volume
          }
        }
      }));

      const gain = atmosphereRef.current.outputGain;
      if (gain) {
        gain.gain.value = volume;
      }

      emitToolActivity('atmosphere', 'volume_change');
    },
    [emitToolActivity]
  );

  const setAtmosphereChimeEnabled = useCallback(
    (enabled: boolean) => {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          atmosphere: {
            ...prev.tools.atmosphere,
            endChimeEnabled: enabled
          }
        }
      }));

      emitToolActivity('atmosphere', 'chime_toggle');
    },
    [emitToolActivity]
  );

  const startNoiseMeter = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          noise: {
            ...prev.tools.noise,
            permission: 'unsupported'
          }
        }
      }));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const context = new window.AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;

      const source = context.createMediaStreamSource(stream);
      source.connect(analyser);

      noiseRef.current.context = context;
      noiseRef.current.stream = stream;
      noiseRef.current.analyser = analyser;
      noiseRef.current.source = source;

      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          noise: {
            ...prev.tools.noise,
            running: true,
            permission: 'granted'
          }
        }
      }));

      const loop = () => {
        const localAnalyser = noiseRef.current.analyser;
        if (!localAnalyser) {
          return;
        }

        const bins = new Uint8Array(localAnalyser.fftSize);
        localAnalyser.getByteTimeDomainData(bins);

        let sum = 0;
        for (let i = 0; i < bins.length; i += 1) {
          const normalized = (bins[i] - 128) / 128;
          sum += normalized * normalized;
        }

        const rms = Math.sqrt(sum / bins.length);
        const percentage = Math.min(100, Math.round(rms * 320));

        setState((prev) => ({
          ...prev,
          tools: {
            ...prev.tools,
            noise: {
              ...prev.tools.noise,
              level: percentage
            }
          }
        }));

        noiseRef.current.rafId = window.requestAnimationFrame(loop);
      };

      noiseRef.current.heartbeatId = window.setInterval(() => {
        emitToolActivity('noise', 'meter_heartbeat');
      }, 15000);

      loop();
      emitToolActivity('noise', 'start_meter');
    } catch {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          noise: {
            ...prev.tools.noise,
            running: false,
            permission: 'denied'
          }
        }
      }));
    }
  }, [emitToolActivity]);

  const toggleNoiseMeter = useCallback(async () => {
    if (stateRef.current.tools.noise.running) {
      stopNoiseMeter();
      emitToolActivity('noise', 'stop_meter');
      return;
    }

    await startNoiseMeter();
  }, [emitToolActivity, startNoiseMeter, stopNoiseMeter]);

  const resetSelectorPool = useCallback(() => {
    cancelSelectorAnimations();
    setState((prev) => {
      const nextStudents = prev.students.map((student) => ({ ...student, picks: 0 }));
      const next = {
        ...prev,
        students: nextStudents,
        tools: {
          ...prev.tools,
          selector: {
            ...prev.tools.selector,
            cyclePickedIds: []
          }
        }
      };

      return {
        ...next,
        tools: {
          ...next.tools,
          selector: {
            ...next.tools.selector,
            pool: computeSelectorPool(next.students, next.tools.selector.cyclePickedIds)
          }
        }
      };
    });

    setSelectorDisplayText('Pick a student to begin');
    setSelectorHighlightStudentId(null);
    emitToolActivity('selector', 'pool_reset');
  }, [cancelSelectorAnimations, emitToolActivity]);

  const setStudentPresence = useCallback(
    (studentId: string, present: boolean) => {
      cancelSelectorAnimations();
      setState((prev) => {
        const nextStudents = prev.students.map((student) =>
          student.id === studentId ? { ...student, present } : student
        );

        const nextCyclePickedIds = prev.tools.selector.cyclePickedIds.filter((pickedId) =>
          nextStudents.some((student) => student.id === pickedId && student.present)
        );

        const next = {
          ...prev,
          students: nextStudents,
          tools: {
            ...prev.tools,
            selector: {
              ...prev.tools.selector,
              cyclePickedIds: nextCyclePickedIds
            }
          }
        };

        return {
          ...next,
          tools: {
            ...next.tools,
            selector: {
              ...next.tools.selector,
              pool: computeSelectorPool(next.students, next.tools.selector.cyclePickedIds)
            }
          }
        };
      });

      setSelectorHighlightStudentId(null);
      emitToolActivity('selector', 'presence_toggle');
    },
    [cancelSelectorAnimations, emitToolActivity]
  );

  const pickStudent = useCallback(async () => {
    if (stateRef.current.tools.selector.isPicking) {
      return;
    }

    const currentPool = stateRef.current.tools.selector.pool;
    if (currentPool.length === 0) {
      setSelectorDisplayText('All present students have been selected. Reset pool to continue.');
      return;
    }

    clearSelectorTimeouts();
    const animationToken = selectorAnimationTokenRef.current + 1;
    selectorAnimationTokenRef.current = animationToken;

    setState((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        selector: {
          ...prev.tools.selector,
          isPicking: true
        }
      }
    }));

    const randomIndex = Math.floor(Math.random() * currentPool.length);
    const selectedStudentId = currentPool[randomIndex];
    const selectedStudent = stateRef.current.students.find((student) => student.id === selectedStudentId);

    if (!selectedStudent) {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          selector: {
            ...prev.tools.selector,
            isPicking: false
          }
        }
      }));
      return;
    }
    setSelectorHighlightStudentId(null);
    if (!prefersReducedMotion) {
      const presentNames = stateRef.current.students
        .filter((student) => student.present)
        .map((student) => student.name);

      setSelectorAnimating(true);
      for (let i = 0; i < 10; i += 1) {
        if (selectorAnimationTokenRef.current !== animationToken) {
          return;
        }

        const randomName = presentNames[Math.floor(Math.random() * presentNames.length)] ?? selectedStudent.name;
        setSelectorDisplayText(randomName);
        await sleep(62);
      }
    }

    if (selectorAnimationTokenRef.current !== animationToken) {
      return;
    }

    setSelectorAnimating(false);
    setSelectorDisplayText(selectedStudent.name);
    setSelectorHighlightStudentId(selectedStudent.id);
    pushSelectorTimeout(() => {
      setSelectorHighlightStudentId((current) => (current === selectedStudent.id ? null : current));
    }, 1100);

    if (selectorAnimationTokenRef.current !== animationToken) {
      return;
    }

    setState((prev) => {
      const nextStudents = prev.students.map((student) =>
        student.id === selectedStudentId ? { ...student, picks: student.picks + 1 } : student
      );

      const next = {
        ...prev,
        students: nextStudents,
        tools: {
          ...prev.tools,
          selector: {
            ...prev.tools.selector,
            selectedStudentId,
            cyclePickedIds: [...prev.tools.selector.cyclePickedIds, selectedStudentId],
            isPicking: false
          }
        }
      };

      return {
        ...next,
        tools: {
          ...next.tools,
          selector: {
            ...next.tools.selector,
            pool: computeSelectorPool(next.students, next.tools.selector.cyclePickedIds)
          }
        }
      };
    });

    eventBusRef.current.emit(DashboardEventTypes.STUDENT_SELECTED, {
      studentId: selectedStudentId,
      studentName: selectedStudent.name,
      at: Date.now()
    });

    emitToolActivity('selector', 'student_selected');
  }, [clearSelectorTimeouts, emitToolActivity, prefersReducedMotion, pushSelectorTimeout]);

  const setTimerDuration = useCallback(
    (durationSec: number, source: 'preset_change' | 'custom_duration') => {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          timer: {
            ...prev.tools.timer,
            durationSec,
            remainingSec: durationSec,
            isRunning: false,
            targetEndAt: null,
            lastFinishedAt: null
          }
        }
      }));

      emitToolActivity('timer', source);
    },
    [emitToolActivity]
  );

  const toggleTimer = useCallback(() => {
    setState((prev) => {
      const timer = prev.tools.timer;

      if (timer.isRunning && timer.targetEndAt) {
        const remainingMs = timer.targetEndAt - Date.now();
        emitToolActivity('timer', 'pause');

        return {
          ...prev,
          tools: {
            ...prev.tools,
            timer: {
              ...timer,
              isRunning: false,
              remainingSec: Math.max(0, Math.ceil(remainingMs / 1000)),
              targetEndAt: null
            }
          }
        };
      }

      emitToolActivity('timer', 'start');
      const startingRemaining = timer.remainingSec <= 0 ? timer.durationSec : timer.remainingSec;

      return {
        ...prev,
        tools: {
          ...prev.tools,
          timer: {
            ...timer,
            isRunning: true,
            remainingSec: startingRemaining,
            targetEndAt: Date.now() + startingRemaining * 1000
          }
        }
      };
    });
  }, [emitToolActivity]);

  const resetTimer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        timer: {
          ...prev.tools.timer,
          isRunning: false,
          targetEndAt: null,
          remainingSec: prev.tools.timer.durationSec,
          lastFinishedAt: null
        }
      }
    }));

    emitToolActivity('timer', 'reset');
  }, [emitToolActivity]);

  const setTimerLinkedAtmosphere = useCallback(
    (linked: boolean) => {
      setState((prev) => ({
        ...prev,
        tools: {
          ...prev.tools,
          timer: {
            ...prev.tools.timer,
            linkedAtmosphere: linked
          }
        }
      }));

      emitToolActivity('timer', 'link_toggle');
    },
    [emitToolActivity]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      let timerFinishedPayload: DashboardEventMap['TIMER_FINISHED'] | null = null;

      setState((prev) => {
        let next = prev;

        if (next.tools.timer.isRunning && next.tools.timer.targetEndAt) {
          const remainingMs = next.tools.timer.targetEndAt - now;
          if (remainingMs <= 0) {
            timerFinishedPayload = {
              at: now,
              linkedAtmosphere: next.tools.timer.linkedAtmosphere
            };

            next = {
              ...next,
              tools: {
                ...next.tools,
                timer: {
                  ...next.tools.timer,
                  isRunning: false,
                  targetEndAt: null,
                  remainingSec: 0,
                  lastFinishedAt: now
                }
              }
            };
          } else {
            next = {
              ...next,
              tools: {
                ...next.tools,
                timer: {
                  ...next.tools.timer,
                  remainingSec: Math.ceil(remainingMs / 1000)
                }
              }
            };
          }
        }

        return next;
      });

      if (timerFinishedPayload) {
        eventBusRef.current.emit(DashboardEventTypes.TIMER_FINISHED, timerFinishedPayload);
        emitToolActivity('timer', 'finished');
      }
    }, 250);

    return () => {
      window.clearInterval(timer);
    };
  }, [emitToolActivity]);

  useEffect(() => {
    return () => {
      selectorAnimationTokenRef.current += 1;
      clearSelectorTimeouts();
      stopNoiseMeter();
      stopAtmosphereNodes();
    };
  }, [clearSelectorTimeouts, stopAtmosphereNodes, stopNoiseMeter]);

  const selectorPoolSize = state.tools.selector.pool.length;
  const selectedStudentName = useMemo(() => {
    if (!state.tools.selector.selectedStudentId) {
      return null;
    }

    return state.students.find((student) => student.id === state.tools.selector.selectedStudentId)?.name ?? null;
  }, [state.students, state.tools.selector.selectedStudentId]);

  return {
    state,
    selectorDisplayText,
    selectorAnimating,
    selectorHighlightStudentId,
    selectedStudentName,
    selectorPoolSize,
    actions: {
      setActiveTab,
      setAtmospherePreset,
      toggleAtmosphere,
      setAtmosphereVolume,
      setAtmosphereChimeEnabled,
      toggleNoiseMeter,
      setStudentPresence,
      resetSelectorPool,
      pickStudent,
      setTimerDuration,
      toggleTimer,
      resetTimer,
      setTimerLinkedAtmosphere
    }
  };
}
