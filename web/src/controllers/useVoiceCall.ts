import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "../config/endpoints";

export type VoiceCallPhase = "idle" | "outgoing" | "incoming" | "connected";

type CallPayload = {
  callId: string;
  fromUserId: string;
  toUserId?: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
};

export function useVoiceCall(token: string | undefined, currentUserId: string | undefined) {
  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingOfferRef = useRef<CallPayload | null>(null);
  const callRef = useRef<{ id: string; peerId: string; phase: VoiceCallPhase } | null>(null);
  const [phase, setPhase] = useState<VoiceCallPhase>("idle");
  const [peerId, setPeerId] = useState("");
  const [callId, setCallId] = useState("");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");

  const clearCall = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current = null;
    }
    peerRef.current?.close();
    peerRef.current = null;
    pendingCandidatesRef.current = [];
    pendingOfferRef.current = null;
    callRef.current = null;
    setPhase("idle");
    setPeerId("");
    setCallId("");
    setMuted(false);
  }, []);

  useEffect(() => {
    if (!token || !currentUserId) return undefined;
    const socket = io(API_BASE_URL, { auth: { token }, transports: ["websocket", "polling"] });
    socketRef.current = socket;

    const setCall = (id: string, otherId: string, nextPhase: VoiceCallPhase) => {
      callRef.current = { id, peerId: otherId, phase: nextPhase };
      setCallId(id);
      setPeerId(otherId);
      setPhase(nextPhase);
    };

    socket.on("call:incoming", (payload: CallPayload) => {
      if (callRef.current) {
        socket.emit("call:reject", { toUserId: payload.fromUserId, callId: payload.callId });
        return;
      }
      setCall(payload.callId, payload.fromUserId, "incoming");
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

  const createPeer = useCallback(async (otherUserId: string, id: string) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    streamRef.current = stream;
    const peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    peerRef.current = peer;
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.ontrack = (event) => {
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

  const startCall = useCallback(async (otherUserId: string) => {
    if (!socketRef.current || callRef.current || !otherUserId) return;
    setError("");
    const id = crypto.randomUUID();
    try {
      setCallId(id); setPeerId(otherUserId); setPhase("outgoing");
      callRef.current = { id, peerId: otherUserId, phase: "outgoing" };
      socketRef.current.emit("call:invite", { toUserId: otherUserId, callId: id, callType: "voice" });
      const peer = await createPeer(otherUserId, id);
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socketRef.current.emit("call:offer", { toUserId: otherUserId, callId: id, offer });
    } catch (caught) {
      setError(caught instanceof DOMException && caught.name === "NotAllowedError" ? "Microphone permission is required." : "Unable to start the voice call.");
      socketRef.current.emit("call:end", { toUserId: otherUserId, callId: id });
      clearCall();
    }
  }, [clearCall, createPeer]);

  const acceptCall = useCallback(async () => {
    const current = callRef.current;
    const offer = pendingOfferRef.current;
    if (!current || !offer?.offer || !socketRef.current) return;
    try {
      const peer = await createPeer(current.peerId, current.id);
      await peer.setRemoteDescription(offer.offer);
      for (const candidate of pendingCandidatesRef.current.splice(0)) await peer.addIceCandidate(candidate);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socketRef.current.emit("call:answer", { toUserId: current.peerId, callId: current.id, answer });
      setPhase("connected");
      current.phase = "connected";
    } catch {
      setError("Unable to accept the voice call.");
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

  return { phase, peerId, callId, muted, error, startCall, acceptCall, rejectCall, endCall, toggleMute };
}
