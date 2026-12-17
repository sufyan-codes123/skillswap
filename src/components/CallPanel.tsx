import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff, X } from 'lucide-react';
import { api } from '../lib/api.ts';
import { realtime } from '../lib/realtime.ts';

export interface ActiveCallRequest {
  targetUserId: number;
  targetName: string;
  callType: 'audio' | 'video';
}

interface IncomingOffer {
  callId: number;
  fromUserId: number;
  fromName: string;
  callType: 'audio' | 'video';
}

interface CallPanelProps {
  outgoingRequest: ActiveCallRequest | null;
  onClearOutgoing: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

export function CallPanel({ outgoingRequest, onClearOutgoing, onNotify }: CallPanelProps) {
  const [incoming, setIncoming] = useState<IncomingOffer | null>(null);
  const [callState, setCallState] = useState<'idle' | 'ringing' | 'connecting' | 'connected'>('idle');
  const [peerName, setPeerName] = useState('');
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const activePeerIdRef = useRef<number | null>(null);
  const activeCallIdRef = useRef<number | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const cleanupCall = (notifyPeer = false) => {
    if (notifyPeer && activePeerIdRef.current) {
      realtime.send('call:end', {
        targetUserId: activePeerIdRef.current,
        callId: activeCallIdRef.current,
      });
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    remoteStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    activePeerIdRef.current = null;
    activeCallIdRef.current = null;
    pendingIceRef.current = [];
    setCallState('idle');
    setMuted(false);
    setCameraOff(false);
    onClearOutgoing();
  };

  const attachStreamsToElements = () => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
    if (remoteAudioRef.current && remoteStreamRef.current) {
      remoteAudioRef.current.srcObject = remoteStreamRef.current;
    }
  };

  useEffect(() => {
    attachStreamsToElements();
  }, [callState, callType]);

  const createPeerConnection = async (targetUserId: number, callId: number | null) => {
    let iceServers: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
    try {
      const cfg = await api.getIceConfig();
      if (cfg.iceServers?.length) iceServers = cfg.iceServers;
    } catch {
      // Fallback to default STUN
    }

    const pc = new RTCPeerConnection({ iceServers });
    pcRef.current = pc;

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        pc.addTrack(track, localStreamRef.current);
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        realtime.send('call:ice', {
          targetUserId,
          callId,
          candidate: e.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (e) => {
      const [stream] = e.streams;
      if (stream) {
        remoteStreamRef.current = stream;
        attachStreamsToElements();
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCallState('connected');
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        cleanupCall(false);
      }
    };

    return pc;
  };

  // Start outgoing call when requested
  useEffect(() => {
    if (!outgoingRequest) return;
    if (callState !== 'idle') {
      onNotify('You already have an active call.', 'error');
      onClearOutgoing();
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Calling requires HTTPS or localhost with microphone/camera access.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: outgoingRequest.callType === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        activePeerIdRef.current = outgoingRequest.targetUserId;
        setPeerName(outgoingRequest.targetName);
        setCallType(outgoingRequest.callType);
        setCallState('ringing');

        const sent = realtime.send('call:invite', {
          targetUserId: outgoingRequest.targetUserId,
          callType: outgoingRequest.callType,
        });
        if (!sent) {
          throw new Error('Real-time connection is not ready. Please try again in a moment.');
        }
      } catch (err) {
        onNotify((err as Error).message, 'error');
        cleanupCall(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [outgoingRequest]);

  // Listen for WebRTC signaling events
  useEffect(() => {
    const offs = [
      realtime.on('call:ringing', (p: { callId: number }) => {
        activeCallIdRef.current = p.callId;
      }),
      realtime.on('call:incoming', (p: IncomingOffer) => {
        if (activePeerIdRef.current) {
          realtime.send('call:decline', {
            targetUserId: p.fromUserId,
            callId: p.callId,
            reason: 'User is busy on another call',
          });
          return;
        }
        setIncoming(p);
      }),
      realtime.on('call:unavailable', (p: { message: string }) => {
        onNotify(p.message || 'Recipient is currently offline.', 'info');
        cleanupCall(false);
      }),
      realtime.on('call:error', (p: { message: string }) => {
        onNotify(p.message || 'Could not place call.', 'error');
        cleanupCall(false);
      }),
      realtime.on('call:declined', (p: { reason?: string }) => {
        onNotify(p.reason ? `Call declined (${p.reason}).` : 'Call declined.', 'info');
        cleanupCall(false);
      }),
      realtime.on('call:accepted', async (p: { callId: number; fromUserId: number }) => {
        try {
          setCallState('connecting');
          activeCallIdRef.current = p.callId;
          const pc = await createPeerConnection(p.fromUserId, p.callId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          realtime.send('call:offer', {
            targetUserId: p.fromUserId,
            callId: p.callId,
            sdp: pc.localDescription,
          });
        } catch (err) {
          onNotify(`Call setup failed: ${(err as Error).message}`, 'error');
          cleanupCall(true);
        }
      }),
      realtime.on('call:offer', async (p: { fromUserId: number; callId: number; sdp: RTCSessionDescriptionInit }) => {
        try {
          let pc = pcRef.current;
          if (!pc) {
            pc = await createPeerConnection(p.fromUserId, p.callId);
          }
          await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
          for (const cand of pendingIceRef.current) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          pendingIceRef.current = [];
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          realtime.send('call:answer', {
            targetUserId: p.fromUserId,
            callId: p.callId,
            sdp: pc.localDescription,
          });
        } catch (err) {
          onNotify(`Could not connect call: ${(err as Error).message}`, 'error');
          cleanupCall(true);
        }
      }),
      realtime.on('call:answer', async (p: { sdp: RTCSessionDescriptionInit }) => {
        try {
          if (!pcRef.current) return;
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(p.sdp));
          for (const cand of pendingIceRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(cand));
          }
          pendingIceRef.current = [];
          setCallState('connected');
        } catch {
          // Handled on close
        }
      }),
      realtime.on('call:ice', async (p: { candidate: RTCIceCandidateInit }) => {
        if (!p.candidate) return;
        if (pcRef.current && pcRef.current.remoteDescription) {
          try {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(p.candidate));
          } catch {
            // Ignore late candidate errors
          }
        } else {
          pendingIceRef.current.push(p.candidate);
        }
      }),
      realtime.on('call:ended', () => {
        onNotify('Call ended.', 'info');
        cleanupCall(false);
      }),
    ];

    return () => {
      offs.forEach((off) => off());
    };
  }, []);

  const handleAcceptIncoming = async () => {
    if (!incoming) return;
    const offer = incoming;
    setIncoming(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Calling requires HTTPS or localhost with microphone/camera access.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: offer.callType === 'video',
      });
      localStreamRef.current = stream;
      activePeerIdRef.current = offer.fromUserId;
      activeCallIdRef.current = offer.callId;
      setPeerName(offer.fromName);
      setCallType(offer.callType);
      setCallState('connecting');
      await createPeerConnection(offer.fromUserId, offer.callId);
      realtime.send('call:accept', {
        targetUserId: offer.fromUserId,
        callId: offer.callId,
      });
    } catch (err) {
      onNotify((err as Error).message, 'error');
      realtime.send('call:decline', {
        targetUserId: offer.fromUserId,
        callId: offer.callId,
        reason: 'Media device unavailable',
      });
      cleanupCall(false);
    }
  };

  const handleDeclineIncoming = () => {
    if (!incoming) return;
    realtime.send('call:decline', {
      targetUserId: incoming.fromUserId,
      callId: incoming.callId,
      reason: 'Declined',
    });
    setIncoming(null);
  };

  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMuted(!track.enabled);
  };

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraOff(!track.enabled);
  };

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay className="hidden" />

      {incoming && (
        <div className="fixed bottom-5 right-5 z-50 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Incoming {incoming.callType === 'video' ? 'Video' : 'Audio'} Call
          </div>
          <div className="mt-1 text-base font-bold text-slate-900">{incoming.fromName}</div>
          <p className="mt-1 text-xs text-slate-500">Wants to start a live peer-to-peer session call.</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={handleAcceptIncoming}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Phone className="h-3.5 w-3.5" />
              Accept
            </button>
            <button
              type="button"
              onClick={handleDeclineIncoming}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              Decline
            </button>
          </div>
        </div>
      )}

      {callState !== 'idle' && (
        <div className="fixed bottom-5 right-5 z-50 w-[min(460px,calc(100vw-24px))] overflow-hidden rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700">
          <div className="flex items-center justify-between bg-slate-800 px-4 py-3">
            <div>
              <div className="text-sm font-bold">{peerName}</div>
              <div className="text-xs text-slate-300">
                {callState === 'ringing' && 'Calling… waiting for answer'}
                {callState === 'connecting' && 'Establishing peer connection…'}
                {callState === 'connected' && `Connected · ${callType === 'video' ? 'Video Call' : 'Audio Call'}`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => cleanupCall(true)}
              aria-label="Close call"
              className="rounded-lg bg-slate-700 p-1.5 text-slate-200 hover:bg-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative flex min-h-[160px] items-center justify-center bg-slate-950">
            {callType === 'video' ? (
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="max-h-72 w-full object-cover"
                />
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute bottom-3 right-3 h-24 w-32 rounded-lg border-2 border-white/80 bg-slate-900 object-cover shadow"
                />
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold">
                  {peerName
                    .split(' ')
                    .filter(Boolean)
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <span className="text-xs text-slate-400">Live encrypted peer-to-peer audio</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 bg-slate-900 px-4 py-3">
            <button
              type="button"
              onClick={toggleMute}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                muted ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {muted ? 'Unmute' : 'Mute'}
            </button>
            {callType === 'video' && (
              <button
                type="button"
                onClick={toggleCamera}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                  cameraOff ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {cameraOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                {cameraOff ? 'Camera On' : 'Camera Off'}
              </button>
            )}
            <button
              type="button"
              onClick={() => cleanupCall(true)}
              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              <PhoneOff className="h-4 w-4" />
              End Call
            </button>
          </div>
        </div>
      )}
    </>
  );
}
