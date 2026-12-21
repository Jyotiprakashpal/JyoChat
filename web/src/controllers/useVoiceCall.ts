import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "../config/endpoints";

export type VoiceCallPhase = "idle" | "outgoing" | "incoming" | "connected";
export type CallType = "voice" | "video";

type CallPayload = {
  callId: string;
  fromUserId: string;
  toUserId?: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  callType?: CallType;
};

export function useVoiceCall(token: string | undefined, currentUserId: string | undefined) {
  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingOfferRef = useRef<CallPayload | null>(null);
  const callRef = useRef<{ id: string; peerId: string; phase: VoiceCallPhase; callType: CallType } | null>(null);
  const [phase, setPhase] = useState<VoiceCallPhase>("idle");
  const [peerId, setPeerId] = useState("");
  const [callId, setCallId] = useState("");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");
  const [callType, setCallType] = useState<CallType>("voice");
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const screenShareSupported = typeof window !== "undefined"
    && window.isSecureContext
    && Boolean(navigator.mediaDevices?.getDisplayMedia);

  const clearCall = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    cameraVideoTrackRef.current = null;
    videoSenderRef.current = null;
    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    peerRef.current?.close();
    peerRef.current = null;
    pendingCandidatesRef.current = [];
    pendingOfferRef.current = null;
    callRef.current = null;
    setPhase("idle");
    setPeerId("");
    setCallId("");
    setMuted(false);
    setCallType("voice");
    setRemoteVideoReady(false);
    setScreenSharing(false);
  }, []);

  useEffect(() => {
    if (!token || !currentUserId) return undefined;
    const socket = io(API_BASE_URL, { auth: { token }, transports: ["websocket", "polling"] });
    socketRef.current = socket;

    const setCall = (id: string, otherId: string, nextPhase: VoiceCallPhase, type: CallType) => {
      callRef.current = { id, peerId: otherId, phase: nextPhase, callType: type };
      setCallId(id);
      setPeerId(otherId);
      setPhase(nextPhase);
    };

    socket.on("call:incoming", (payload: CallPayload) => {
      if (callRef.current) {
        socket.emit("call:reject", { toUserId: payload.fromUserId, callId: payload.callId });
        return;
      }
      setCallType(payload.callType === "video" ? "video" : "voice");
      setCall(payload.callId, payload.fromUserId, "incoming", payload.callType === "video" ? "video" : "voice");
    });
    socket.on("call:offer", (payload: CallPayload) => {
      pendingOfferRef.current = payload;
    });
    socket.on("call:answer", async (payload: CallPayload) => {
      if (!peerRef.current || !payload.answer) return;
      await peerRef.current.setRemoteDescription(payload.answer);
      setPhase("connected");
      if (callRef.current) callRef.current.phase = "connected";
      for (const candidate of pendingCandidatesRef.current.splice(0)) await peerRef.current.addIceCandidate(candidate);
    });
    socket.on("call:accepted", () => undefined);
    socket.on("call:ice-candidate", async (payload: CallPayload) => {
      if (!payload.candidate) return;
      if (peerRef.current?.remoteDescription) await peerRef.current.addIceCandidate(payload.candidate);
      else pendingCandidatesRef.current.push(payload.candidate);
    });
    socket.on("call:rejected", () => { setError("The call was declined."); clearCall(); });
    socket.on("call:ended", clearCall);
    socket.on("connect_error", () => setError("Real-time calling is unavailable right now."));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      clearCall();
    };
  }, [clearCall, currentUserId, token]);

  const createPeer = useCallback(async (otherUserId: string, id: string, type: CallType) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === "video" });
    streamRef.current = stream;
    cameraVideoTrackRef.current = stream.getVideoTracks()[0] || null;
    if (localVideoRef.current && type === "video") {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.muted = true;
      void localVideoRef.current.play().catch(() => undefined);
    }
    const peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    peerRef.current = peer;
    stream.getTracks().forEach((track) => {
      const sender = peer.addTrack(track, stream);
      if (track.kind === "video") videoSenderRef.current = sender;
    });
    peer.ontrack = (event) => {
      if (type === "video" && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
        setRemoteVideoReady(true);
        void remoteVideoRef.current.play().catch(() => undefined);
        return;
      }
      const audio = remoteAudioRef.current || new Audio();
      audio.autoplay = true;
      audio.srcObject = event.streams[0];
      remoteAudioRef.current = audio;
      void audio.play().catch(() => undefined);
    };
    peer.onicecandidate = (event) => {
      if (event.candidate) socketRef.current?.emit("call:ice-candidate", { toUserId: otherUserId, callId: id, candidate: event.candidate.toJSON() });
    };
    peer.onconnectionstatechange = () => {
      if (["failed", "closed", "disconnected"].includes(peer.connectionState)) clearCall();
      if (peer.connectionState === "connected") {
        setPhase("connected");
        if (callRef.current) callRef.current.phase = "connected";
      }
    };
    return peer;
  }, [clearCall]);

  const startCall = useCallback(async (otherUserId: string, type: CallType = "voice") => {
    if (!socketRef.current || callRef.current || !otherUserId) return;
    setError("");
    const id = crypto.randomUUID();
    try {
      setCallId(id); setPeerId(otherUserId); setPhase("outgoing");
      callRef.current = { id, peerId: otherUserId, phase: "outgoing", callType: type };
      setCallType(type);
      socketRef.current.emit("call:invite", { toUserId: otherUserId, callId: id, callType: type });
      const peer = await createPeer(otherUserId, id, type);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socketRef.current.emit("call:offer", { toUserId: otherUserId, callId: id, offer });
    } catch (caught) {
      setError(caught instanceof DOMException && caught.name === "NotAllowedError"
        ? `${type === "video" ? "Camera and microphone" : "Microphone"} permission is required.`
        : `Unable to start the ${type} call.`);
      socketRef.current.emit("call:end", { toUserId: otherUserId, callId: id });
      clearCall();
    }
  }, [clearCall, createPeer]);

  const acceptCall = useCallback(async () => {
    const current = callRef.current;
    const offer = pendingOfferRef.current;
    if (!current || !offer?.offer || !socketRef.current) return;
    try {
      const type = current.callType === "video" ? "video" : "voice";
      const peer = await createPeer(current.peerId, current.id, type);
      await peer.setRemoteDescription(offer.offer);
      for (const candidate of pendingCandidatesRef.current.splice(0)) await peer.addIceCandidate(candidate);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socketRef.current.emit("call:answer", { toUserId: current.peerId, callId: current.id, answer });
      setPhase("connected");
      current.phase = "connected";
    } catch {
      setError(`Unable to accept the ${callType} call.`);
      clearCall();
    }
  }, [clearCall, createPeer]);

  const rejectCall = useCallback(() => {
    const current = callRef.current;
    if (current) socketRef.current?.emit("call:reject", { toUserId: current.peerId, callId: current.id });
    clearCall();
  }, [clearCall]);

  const endCall = useCallback(() => {
    const current = callRef.current;
    if (current) socketRef.current?.emit("call:end", { toUserId: current.peerId, callId: current.id });
    clearCall();
  }, [clearCall]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  }, [muted]);

  const stopScreenShare = useCallback(async () => {
    const cameraTrack = cameraVideoTrackRef.current;
    if (videoSenderRef.current && cameraTrack) await videoSenderRef.current.replaceTrack(cameraTrack);
    const screenStream = screenStreamRef.current;
    screenStreamRef.current = null;
    screenStream?.getTracks().forEach((track) => { track.onended = null; track.stop(); });
    if (localVideoRef.current && cameraTrack) {
      localVideoRef.current.srcObject = new MediaStream([cameraTrack]);
      void localVideoRef.current.play().catch(() => undefined);
    }
    setScreenSharing(false);
  }, []);

  const toggleScreenShare = useCallback(async () => {
    if (callType !== "video" || phase !== "connected" || !videoSenderRef.current) return;
    if (screenSharing) {
      await stopScreenShare();
      return;
    }
    if (!screenShareSupported) {
      setError(window.isSecureContext ? "Screen sharing is not supported by this browser." : "Screen sharing requires HTTPS or localhost.");
      return;
    }
    setError("");
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = screen.getVideoTracks()[0];
      if (!screenTrack) return;
      await videoSenderRef.current.replaceTrack(screenTrack);
      screenStreamRef.current = screen;
      screenTrack.onended = () => { void stopScreenShare(); };
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = new MediaStream([screenTrack]);
        localVideoRef.current.muted = true;
        void localVideoRef.current.play().catch(() => undefined);
      }
      setScreenSharing(true);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "NotAllowedError") setError("Screen sharing permission was cancelled.");
      else setError("Unable to share your screen.");
    }
  }, [callType, phase, screenShareSupported, screenSharing, stopScreenShare]);

  return {
    phase,
    peerId,
    callId,
    callType,
    remoteVideoReady,
    muted,
    error,
    localVideoRef,
    remoteVideoRef,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    screenSharing,
    screenShareSupported,
    toggleScreenShare,
  };
}
