'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { appointmentAPI } from '@/utils/api';
import { CalendarCheck, Clock3, Copy, Maximize2, Mic, MicOff, Minimize2, MonitorUp, PhoneOff, Video, VideoOff, Volume2, VolumeX } from 'lucide-react';

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
  const turnUrls = process.env.NEXT_PUBLIC_TURN_URLS;

  if (turnUrls) {
    servers.push({
      urls: turnUrls.split(',').map((url) => url.trim()).filter(Boolean),
      username: process.env.NEXT_PUBLIC_TURN_USERNAME || undefined,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL || undefined,
    });
  }

  return servers;
}

const rtcConfig: RTCConfiguration = {
  iceServers: buildIceServers(),
};

export default function TeleconsultationRoomPage() {
  const params = useParams();
  const roomId = params.roomId as string;
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const lastSignalIdRef = useRef(0);
  const pollingRef = useRef<number | null>(null);
  const pollingInFlightRef = useRef(false);
  const offerRetryRef = useRef<number | null>(null);
  const connectionTimeoutRef = useRef<number | null>(null);
  const mediaHealthRef = useRef<number | null>(null);
  const videoStatsRef = useRef({ framesDecoded: 0, staleChecks: 0 });
  const startingRef = useRef(false);
  const offerInFlightRef = useRef(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const localPreviewRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, offsetX: 0, offsetY: 0 });
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);

  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Esperando inicio de la sala');
  const [joined, setJoined] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [remoteAudioEnabled, setRemoteAudioEnabled] = useState(true);
  const [remoteMicEnabled, setRemoteMicEnabled] = useState(true);
  const [remoteCameraEnabled, setRemoteCameraEnabled] = useState(true);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [localPosition, setLocalPosition] = useState<{ left: number; top: number } | null>(null);

  const attachLocalPreview = useCallback(() => {
    if (!localVideoRef.current || !localStreamRef.current) return;
    localVideoRef.current.srcObject = localStreamRef.current;
    localVideoRef.current.play().catch(() => null);
  }, []);

  const attachRemotePreview = useCallback((stream = remoteStreamRef.current) => {
    if (!remoteVideoRef.current || !stream) return;
    remoteVideoRef.current.srcObject = stream;
    remoteVideoRef.current.muted = !remoteAudioEnabled;
    remoteVideoRef.current.play().catch(() => null);
  }, [remoteAudioEnabled]);

  const sendSignal = useCallback(
    async (type: string, payload: any) => {
      await appointmentAPI.postTeleconsultationSignal(roomId, { type, payload });
    },
    [roomId]
  );

  const publishOffer = useCallback(async (force = false) => {
    const peer = peerRef.current;
    if (!peer) return;
    // Evita ofertas simultáneas (reintento periódico y aviso de ingreso).
    if (offerInFlightRef.current) return;
    if (!force && peer.connectionState === 'connected') return;
    if (peer.signalingState !== 'stable') return;

    offerInFlightRef.current = true;
    try {
      peer.restartIce?.();
      const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await peer.setLocalDescription(offer);
      await sendSignal('offer', offer);
    } finally {
      offerInFlightRef.current = false;
    }
  }, [sendSignal]);

  const requestVideoRecovery = useCallback(async () => {
    const peer = peerRef.current;
    if (!peer || peer.connectionState === 'closed') return;

    setStatus('Video congelado. Reintentando conexion de video...');
    attachLocalPreview();
    attachRemotePreview();

    try {
      if (room?.is_moderator) {
        await publishOffer(true);
      } else {
        peer.restartIce?.();
        await sendSignal('renegotiate-needed', { reason: 'video-frozen' });
      }
    } catch (err) {
      console.error('Video recovery error:', err);
    }
  }, [attachLocalPreview, attachRemotePreview, publishOffer, room?.is_moderator, sendSignal]);

  const startMediaHealthMonitor = useCallback(() => {
    if (mediaHealthRef.current) return;

    mediaHealthRef.current = window.setInterval(async () => {
      const peer = peerRef.current;
      if (!peer || peer.connectionState === 'closed') return;

      attachLocalPreview();
      attachRemotePreview();

      if (!remoteStreamRef.current) return;

      try {
        const stats = await peer.getStats();
        let framesDecoded: number | null = null;

        stats.forEach((report) => {
          if (report.type === 'inbound-rtp' && report.kind === 'video' && !report.isRemote) {
            framesDecoded = Number(report.framesDecoded || 0);
          }
        });

        if (framesDecoded === null || peer.connectionState !== 'connected') return;

        if (framesDecoded > videoStatsRef.current.framesDecoded) {
          videoStatsRef.current = { framesDecoded, staleChecks: 0 };
          return;
        }

        videoStatsRef.current.staleChecks += 1;
        if (videoStatsRef.current.staleChecks >= 3) {
          videoStatsRef.current.staleChecks = 0;
          await requestVideoRecovery();
        }
      } catch (err) {
        console.error('Media health monitor error:', err);
      }
    }, 4000);
  }, [attachLocalPreview, attachRemotePreview, requestVideoRecovery]);

  const ensurePeer = useCallback(() => {
    if (peerRef.current) return peerRef.current;

    const peer = new RTCPeerConnection(rtcConfig);
    peerRef.current = peer;

    localStreamRef.current?.getTracks().forEach((track) => {
      peer.addTrack(track, localStreamRef.current as MediaStream);
    });

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal('ice-candidate', event.candidate).catch((err) => console.error('ICE signal error:', err));
      }
    };

    peer.ontrack = (event) => {
      const [stream] = event.streams;
      if (stream) {
        remoteStreamRef.current = stream;
        setRemoteConnected(true);
        attachRemotePreview(stream);
        stream.getVideoTracks().forEach((track) => {
          track.onmute = () => {
            setRemoteCameraEnabled(false);
            setStatus('La otra persona apago la camara.');
          };
          track.onunmute = () => {
            setRemoteCameraEnabled(true);
            setStatus('La camara de la otra persona esta activa.');
          };
          track.onended = () => {
            setRemoteCameraEnabled(false);
            setStatus('La otra camara dejo de enviar video.');
          };
        });
      }
    };

    peer.onconnectionstatechange = () => {
      const state = peer.connectionState;
      setConnectionState(state);
      if (state === 'connected') {
        if (offerRetryRef.current) window.clearInterval(offerRetryRef.current);
        if (connectionTimeoutRef.current) window.clearTimeout(connectionTimeoutRef.current);
        offerRetryRef.current = null;
        connectionTimeoutRef.current = null;
        setStatus('Conectado');
      }
      if (state === 'connecting') setStatus('Conectando...');
      if (state === 'disconnected') setStatus('Conexion interrumpida');
      if (state === 'failed') setStatus('No se pudo conectar. Reintenta entrar a la sala.');
    };

    peer.oniceconnectionstatechange = () => {
      if (peer.iceConnectionState === 'checking') {
        setStatus('Buscando ruta segura entre medico y paciente...');
      }
      if (peer.iceConnectionState === 'failed') {
        setStatus('No se encontro ruta de red. Configura un servidor TURN para teleconsultas fuera de la misma red.');
      }
    };

    return peer;
  }, [attachRemotePreview, sendSignal]);

  const startPolling = useCallback(() => {
    if (pollingRef.current) return;

    pollingRef.current = window.setInterval(async () => {
      // `setInterval` no espera al ciclo anterior: sin este candado dos ciclos
      // solapados procesan la misma respuesta y aplican dos veces un SDP.
      if (pollingInFlightRef.current) return;
      pollingInFlightRef.current = true;
      try {
        const response = await appointmentAPI.getTeleconsultationSignals(roomId, lastSignalIdRef.current);
        const signals = response.data || [];
        for (const signal of signals) {
          lastSignalIdRef.current = Math.max(lastSignalIdRef.current, Number(signal.id || 0));
          const peer = ensurePeer();

          if (signal.type === 'offer') {
            setStatus('El medico inicio la sala. Conectando...');
            await peer.setRemoteDescription(new RTCSessionDescription(signal.payload));
            for (const candidate of pendingIceCandidatesRef.current) {
              await peer.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => null);
            }
            pendingIceCandidatesRef.current = [];
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            await sendSignal('answer', answer);
          }

          if (signal.type === 'answer') {
            // La respuesta corresponde a la oferta vigente, no solo a la
            // primera: sin esto una renegociación (recuperación de video o
            // reingreso) quedaba en `have-local-offer` para siempre.
            if (peer.signalingState === 'have-local-offer') {
              await peer.setRemoteDescription(new RTCSessionDescription(signal.payload));
              for (const candidate of pendingIceCandidatesRef.current) {
                await peer.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => null);
              }
              pendingIceCandidatesRef.current = [];
            }
          }

          // El otro extremo acaba de entrar (o volvió a entrar): el médico
          // renegocia para que reciba una oferta nueva.
          if (signal.type === 'join' && room?.is_moderator) {
            await publishOffer(true);
          }

          if (signal.type === 'media-state') {
            setRemoteMicEnabled(signal.payload?.micEnabled !== false);
            setRemoteCameraEnabled(signal.payload?.cameraEnabled !== false);
          }

          if (signal.type === 'renegotiate-needed' && room?.is_moderator) {
            await publishOffer(true);
          }

          if (signal.type === 'ice-candidate') {
            if (peer.remoteDescription) {
              await peer.addIceCandidate(new RTCIceCandidate(signal.payload)).catch(() => null);
            } else {
              pendingIceCandidatesRef.current.push(signal.payload);
            }
          }
        }
      } catch (err) {
        console.error('Signal polling error:', err);
      } finally {
        pollingInFlightRef.current = false;
      }
    }, 1200);
  }, [ensurePeer, publishOffer, room?.is_moderator, roomId, sendSignal]);

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await appointmentAPI.getTeleconsultationRoom(roomId);
      setRoom(response.data);
    } catch (err: any) {
      setError(err.message || 'Teleconsulta no disponible.');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    loadRoom();
    return () => {
      if (pollingRef.current) window.clearInterval(pollingRef.current);
      if (offerRetryRef.current) window.clearInterval(offerRetryRef.current);
      if (connectionTimeoutRef.current) window.clearTimeout(connectionTimeoutRef.current);
      if (mediaHealthRef.current) window.clearInterval(mediaHealthRef.current);
      peerRef.current?.close();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenTrackRef.current?.stop();
    };
  }, [loadRoom]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    if (fullscreen) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [fullscreen]);

  useEffect(() => {
    if (!callStartedAt) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => setElapsedSeconds(Math.floor((Date.now() - callStartedAt) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [callStartedAt]);

  useEffect(() => {
    if (joined) {
      attachLocalPreview();
      attachRemotePreview();
      startMediaHealthMonitor();
    }
  }, [attachLocalPreview, attachRemotePreview, joined, startMediaHealthMonitor]);

  const joinRoom = async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    setError('');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('unsupported-media');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      attachLocalPreview();

      setJoined(true);
      setCallStartedAt(Date.now());
      setStatus(room?.is_moderator ? 'Iniciando sala interna...' : 'Esperando al medico...');
      const peer = ensurePeer();
      // Avisa al otro extremo para que renegocie: un paciente que refresca la
      // página o vuelve a entrar necesita una oferta nueva del médico.
      const joinResponse = await sendSignal('join', {
        role: room?.is_moderator ? 'moderator' : 'participant',
      }).catch(() => null);
      // Arranca el cursor en el id de nuestro propio aviso: así la conexión
      // nueva no reprocesa ofertas, respuestas e ICE de sesiones anteriores.
      const joinSignalId = Number((joinResponse as any)?.data?.id || 0);
      if (joinSignalId > 0) lastSignalIdRef.current = Math.max(lastSignalIdRef.current, joinSignalId);
      startPolling();
      startMediaHealthMonitor();
      if (connectionTimeoutRef.current) window.clearTimeout(connectionTimeoutRef.current);
      connectionTimeoutRef.current = window.setTimeout(() => {
        if (peerRef.current?.connectionState !== 'connected') {
          setStatus('Sigue conectando. Si medico y paciente estan en redes distintas, necesitas TURN.');
        }
      }, 20000);

      if (room?.is_moderator) {
        await publishOffer();
        if (offerRetryRef.current) window.clearInterval(offerRetryRef.current);
        offerRetryRef.current = window.setInterval(() => {
          publishOffer().catch((err) => console.error('Offer retry error:', err));
        }, 5000);
        setStatus('Sala iniciada. Esperando al paciente...');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.message === 'unsupported-media') {
        setError('Este navegador no permite llamadas de video. Abre la sala en Safari o Chrome actualizado usando HTTPS.');
      } else if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') {
        setError('El navegador bloqueo la camara o el microfono. Concede los permisos y vuelve a entrar.');
      } else if (err?.name === 'NotFoundError') {
        setError('No se encontro una camara o un microfono disponible en este dispositivo.');
      } else {
        setError('No se pudo acceder a camara o microfono. Revisa los permisos del navegador.');
      }
    } finally {
      startingRef.current = false;
    }
  };

  const toggleMic = () => {
    const next = !micEnabled;
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = next;
    });
    setMicEnabled(next);
    sendSignal('media-state', { micEnabled: next, cameraEnabled }).catch((err) => console.error('Media state signal error:', err));
  };

  const toggleCamera = () => {
    const next = !cameraEnabled;
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = next;
    });
    setCameraEnabled(next);
    sendSignal('media-state', { micEnabled, cameraEnabled: next }).catch((err) => console.error('Media state signal error:', err));
  };

  const toggleRemoteAudio = () => {
    const next = !remoteAudioEnabled;
    if (remoteVideoRef.current) remoteVideoRef.current.muted = !next;
    setRemoteAudioEnabled(next);
    if (next) remoteVideoRef.current?.play().catch(() => null);
  };

  const copyRoomLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus('Enlace copiado');
    } catch (err) {
      console.error('Copy room link error:', err);
      setStatus('No se pudo copiar el enlace');
    }
  };

  const startDraggingLocalPreview = (event: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const preview = localPreviewRef.current;
    if (!stage || !preview) return;

    const stageRect = stage.getBoundingClientRect();
    const previewRect = preview.getBoundingClientRect();
    setLocalPosition({ left: previewRect.left - stageRect.left, top: previewRect.top - stageRect.top });
    dragRef.current = {
      active: true,
      offsetX: event.clientX - previewRect.left,
      offsetY: event.clientY - previewRect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const dragLocalPreview = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !stageRef.current || !localPreviewRef.current) return;
    const stageRect = stageRef.current.getBoundingClientRect();
    const preview = localPreviewRef.current;
    const maxLeft = Math.max(8, stageRect.width - preview.offsetWidth - 8);
    const maxTop = Math.max(8, stageRect.height - preview.offsetHeight - 8);
    const left = Math.min(maxLeft, Math.max(8, event.clientX - stageRect.left - dragRef.current.offsetX));
    const top = Math.min(maxTop, Math.max(8, event.clientY - stageRect.top - dragRef.current.offsetY));
    setLocalPosition({ left, top });
  };

  const stopDraggingLocalPreview = (event: PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const toggleScreenShare = async () => {
    const peer = peerRef.current;
    if (!peer) return;

    try {
      const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
      if (!sender) return;

      if (sharingScreen) {
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
        await sender.replaceTrack(cameraTrack || null);
        screenTrackRef.current?.stop();
        screenTrackRef.current = null;
        setSharingScreen(false);
        return;
      }

      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = displayStream.getVideoTracks()[0];
      await sender.replaceTrack(screenTrack);
      screenTrackRef.current = screenTrack;
      setSharingScreen(true);
      screenTrack.onended = () => {
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
        sender.replaceTrack(cameraTrack || null).catch(() => null);
        screenTrackRef.current = null;
        setSharingScreen(false);
      };
    } catch (err) {
      console.error('Screen sharing error:', err);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (fullscreen) {
        setFullscreen(false);
        return;
      }
      // iOS Safari no pone en pantalla completa un div, pero el vídeo nativo sí.
      // Sin pantalla completa de elemento, usamos la del reproductor.
      const video = remoteVideoRef.current as
        | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
        | null;
      if (!document.documentElement.requestFullscreen && video?.srcObject && video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
        return;
      }
      if (stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else {
        setFullscreen(true);
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
      setFullscreen(true);
    }
  };

  const leaveRoom = () => {
    if (pollingRef.current) window.clearInterval(pollingRef.current);
    if (offerRetryRef.current) window.clearInterval(offerRetryRef.current);
    if (connectionTimeoutRef.current) window.clearTimeout(connectionTimeoutRef.current);
    if (mediaHealthRef.current) window.clearInterval(mediaHealthRef.current);
    pollingRef.current = null;
    pollingInFlightRef.current = false;
    offerRetryRef.current = null;
    connectionTimeoutRef.current = null;
    mediaHealthRef.current = null;
    pendingIceCandidatesRef.current = [];
    videoStatsRef.current = { framesDecoded: 0, staleChecks: 0 };
    peerRef.current?.close();
    peerRef.current = null;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenTrackRef.current?.stop();
    screenTrackRef.current = null;
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    setRemoteConnected(false);
    setRemoteMicEnabled(true);
    setRemoteCameraEnabled(true);
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setJoined(false);
    setSharingScreen(false);
    setFullscreen(false);
    setCallStartedAt(null);
    setConnectionState('new');
    setStatus('Saliste de la sala');
  };

  const formatDuration = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  return (
    <ProtectedRoute>
      <div className="min-h-[100dvh] bg-slate-950 text-slate-100">
        <div className="mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col gap-3 p-3 sm:p-5">
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200">
                <Video className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold leading-tight text-white">Teleconsulta</h1>
                <p className="truncate text-xs text-slate-400">
                  {room
                    ? `${room.doctor_first_name} ${room.doctor_last_name} · ${room.patient_first_name} ${room.patient_last_name}`
                    : 'Sala segura de SaludClick'}
                </p>
                <p className="truncate text-[11px] text-slate-500">{status}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-8 items-center gap-2 rounded-full px-3 text-xs font-semibold ${
                  connectionState === 'connected'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : connectionState === 'failed'
                      ? 'bg-rose-500/10 text-rose-300'
                      : 'bg-amber-500/10 text-amber-200'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connectionState === 'connected'
                      ? 'bg-emerald-400'
                      : connectionState === 'failed'
                        ? 'bg-rose-400'
                        : 'bg-amber-400'
                  }`}
                />
                {connectionState === 'connected'
                  ? 'Conectado'
                  : connectionState === 'failed'
                    ? 'Conexión fallida'
                    : joined
                      ? 'Conectando...'
                      : 'Sin iniciar'}
              </span>
              {joined && (
                <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/5 px-3 text-xs font-semibold text-slate-300">
                  <Clock3 className="h-3.5 w-3.5" />
                  {formatDuration(elapsedSeconds)}
                </span>
              )}
            </div>
          </header>

          {loading ? (
            <main className="flex flex-1 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-sm text-slate-400">
              Cargando sala...
            </main>
          ) : error ? (
            <main className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-rose-500/20 bg-rose-500/5 p-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
                <VideoOff className="h-6 w-6" />
              </span>
              <p className="max-w-md text-sm text-rose-200">{error}</p>
              <button
                onClick={loadRoom}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-slate-200 hover:bg-white/5"
                type="button"
              >
                Reintentar
              </button>
            </main>
          ) : room ? (
            <main className="grid flex-1 gap-3 lg:grid-cols-[1fr_320px]">
              {/* `relative` y `fixed` no pueden convivir: con las dos clases el
                  elemento se quedaba en el flujo y la pantalla completa salía
                  desplazada (se notaba sobre todo en móvil). */}
              <section
                ref={stageRef}
                style={fullscreen ? { width: '100vw', height: '100dvh', minHeight: '100dvh' } : undefined}
                className={`overflow-hidden border border-white/10 bg-slate-900 ${
                  fullscreen
                    ? 'fixed inset-0 z-[100] h-[100dvh] rounded-none'
                    : 'relative h-[calc(100dvh-8.5rem)] min-h-[420px] max-h-[820px] rounded-3xl'
                }`}
              >
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  muted={!remoteAudioEnabled}
                  playsInline
                  className={
                    fullscreen
                      ? 'h-full min-h-0 w-full bg-black object-contain'
                      : 'absolute inset-0 h-full w-full bg-black object-cover'
                  }
                />

                {!joined && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950 bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.22),_transparent_55%)] p-6 text-center">
                    <div className="w-full max-w-sm space-y-5">
                      <div className="flex items-center justify-center -space-x-3">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-slate-800 text-lg font-bold text-slate-200">
                          {(room.doctor_first_name || 'M').charAt(0)}
                        </span>
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-violet-500/20 text-lg font-bold text-violet-100">
                          {(room.patient_first_name || 'P').charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="text-xl font-bold">Sala de teleconsulta</p>
                        <p className="mt-1 text-sm text-slate-400">
                          {room.doctor_first_name} {room.doctor_last_name} · {room.patient_first_name} {room.patient_last_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {String(room.appointment_date).slice(0, 10)} · {String(room.appointment_time).slice(0, 5)}
                        </p>
                      </div>
                      <button
                        onClick={joinRoom}
                        type="button"
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 text-sm font-bold text-white shadow-lg shadow-violet-950/50 transition hover:bg-violet-500"
                      >
                        <Video className="h-5 w-5" />
                        Entrar a la sala
                      </button>
                      <p className="text-xs text-slate-500">
                        Se pedirán permisos de cámara y micrófono. La llamada se conecta dentro de SaludClick.
                      </p>
                    </div>
                  </div>
                )}

                {joined && remoteConnected && !remoteCameraEnabled && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/95 text-center text-white">
                    <div>
                      <VideoOff className="mx-auto mb-3 h-12 w-12 text-slate-500" />
                      <p className="text-lg font-bold">La otra persona apagó la cámara</p>
                      <p className="mt-1 text-sm text-slate-400">El audio puede continuar activo.</p>
                    </div>
                  </div>
                )}

                {joined && (
                  <>
                    {remoteConnected && !remoteMicEnabled && (
                      <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-rose-600/90 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                        <MicOff className="h-3.5 w-3.5" />Micrófono apagado
                      </div>
                    )}
                    <button
                      onClick={toggleRemoteAudio}
                      className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-slate-950/70 text-white backdrop-blur hover:bg-slate-900"
                      type="button"
                      aria-label={remoteAudioEnabled ? 'Silenciar audio remoto' : 'Activar audio remoto'}
                      title={remoteAudioEnabled ? 'Silenciar audio remoto' : 'Activar audio remoto'}
                    >
                      {remoteAudioEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                    </button>

                    <div
                      ref={localPreviewRef}
                      onPointerDown={startDraggingLocalPreview}
                      onPointerMove={dragLocalPreview}
                      onPointerUp={stopDraggingLocalPreview}
                      onPointerCancel={stopDraggingLocalPreview}
                      style={localPosition ? { left: localPosition.left, top: localPosition.top, touchAction: 'none' } : { right: 16, bottom: 92, touchAction: 'none' }}
                      className="absolute h-28 w-40 cursor-grab overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl active:cursor-grabbing sm:h-36 sm:w-48"
                      title="Mueve tu cámara"
                    >
                      <video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full scale-x-[-1] object-cover" />
                      {!cameraEnabled && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-900 text-center text-white">
                          <VideoOff className="h-6 w-6 text-rose-300" />
                          <span className="text-xs">Cámara apagada</span>
                        </div>
                      )}
                      {!micEnabled && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-rose-600 p-1.5 text-white">
                          <MicOff className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-white/10 bg-slate-950/85 p-1.5 text-white shadow-2xl backdrop-blur-xl">
                      <ActionButton onClick={toggleMic} active={micEnabled} label={micEnabled ? 'Silenciar micrófono' : 'Activar micrófono'}>
                        {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                      </ActionButton>
                      <ActionButton onClick={toggleCamera} active={cameraEnabled} label={cameraEnabled ? 'Apagar cámara' : 'Encender cámara'}>
                        {cameraEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                      </ActionButton>
                      <ActionButton onClick={toggleScreenShare} active={sharingScreen} label={sharingScreen ? 'Dejar de compartir' : 'Compartir pantalla'}>
                        <MonitorUp className="h-5 w-5" />
                      </ActionButton>
                      <ActionButton onClick={toggleFullscreen} active={fullscreen} label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}>
                        {fullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                      </ActionButton>
                      <button
                        onClick={leaveRoom}
                        className="ml-1 inline-flex h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-500"
                        aria-label="Salir de la sala"
                        title="Salir de la sala"
                        type="button"
                      >
                        <PhoneOff className="h-5 w-5" />
                        <span className="hidden sm:inline">Salir</span>
                      </button>
                    </div>
                  </>
                )}
              </section>

              <aside className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-5 w-5 text-violet-300" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Detalles de la cita</h2>
                </div>

                <div className="space-y-2">
                  <DetailRow label="Médico" value={`${room.doctor_first_name} ${room.doctor_last_name}`} />
                  <DetailRow label="Paciente" value={`${room.patient_first_name} ${room.patient_last_name}`} />
                  <DetailRow label="Fecha" value={String(room.appointment_date).slice(0, 10)} />
                  <DetailRow label="Hora" value={String(room.appointment_time).slice(0, 5)} />
                  <DetailRow label="Tu rol" value={room.is_moderator ? 'Médico anfitrión' : 'Paciente'} />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${micEnabled ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}`}>
                    {micEnabled ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}
                    {micEnabled ? 'Micrófono activo' : 'Micrófono apagado'}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cameraEnabled ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}`}>
                    {cameraEnabled ? <Video className="h-3 w-3" /> : <VideoOff className="h-3 w-3" />}
                    {cameraEnabled ? 'Cámara activa' : 'Cámara apagada'}
                  </span>
                  {sharingScreen && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-200">
                      <MonitorUp className="h-3 w-3" />Compartiendo pantalla
                    </span>
                  )}
                </div>

                <div className="mt-auto space-y-2 pt-2">
                  <button
                    onClick={copyRoomLink}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"
                    type="button"
                  >
                    <Copy className="h-4 w-4" />
                    Copiar enlace de la sala
                  </button>
                  {joined && (
                    <button
                      onClick={leaveRoom}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/15"
                      type="button"
                    >
                      <PhoneOff className="h-4 w-4" />
                      Salir de la sala
                    </button>
                  )}
                </div>
              </aside>
            </main>
          ) : null}
        </div>
      </div>
    </ProtectedRoute>
  );
}

function ActionButton({ onClick, active, label, children }: { onClick: () => void; active: boolean; label: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      type="button"
      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition ${
        active
          ? 'border-white/10 bg-white/10 text-white hover:bg-white/20'
          : 'border-rose-500/30 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
      }`}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <span className="truncate text-sm font-semibold text-slate-200">{value}</span>
    </div>
  );
}
