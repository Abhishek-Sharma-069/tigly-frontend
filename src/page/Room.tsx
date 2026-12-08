import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import socket from "../config/socket";
import VideoCard from "../component/VideoCard";
import ControlCard from "../component/ControlCard";

const iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
if (import.meta.env.VITE_TURN_URL) iceServers.push({
  urls: import.meta.env.VITE_TURN_URL.split(","),
  username: import.meta.env.VITE_TURN_USERNAME,
  credential: import.meta.env.VITE_TURN_PASSWORD,
});

export default function Room() {
  const [params] = useSearchParams();
  const name = params.get("name")?.trim();
  const [local, setLocal] = useState<MediaStream | null>(null);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState("Allow camera and microphone access to start.");
  const [matched, setMatched] = useState(false);
  const skip = useRef<() => void>(() => {});

  useEffect(() => {
    if (!name) return;
    let closed = false;
    let media: MediaStream | undefined;
    let active: { id: string; pc: RTCPeerConnection; ice: RTCIceCandidateInit[] } | undefined;
    function reset() {
      const old = active;
      active = undefined;
      old?.pc.close();
      setRemote(null);
      setMatched(false);
    }
    function join() {
      if (!media || !socket.connected) return;
      socket.emit("join_room", { name });
      setStatus("Looking for a stranger…");
    }
    function disconnected() {
      reset();
      setStatus("Reconnecting to the room server…");
    }
    function failed(pc: RTCPeerConnection) {
      if (active?.pc === pc) setStatus("Media connection failed. Skip to try another stranger.");
    }
    async function match({ roomId, type }: { roomId: string; type: string }) {
      if (!media) return;
      reset();
      const pc = new RTCPeerConnection({ iceServers });
      active = { id: roomId, pc, ice: [] };
      setMatched(true);
      setStatus("Matched · Connecting media…");
      const incoming = new MediaStream();
      pc.ontrack = ({ track }) => {
        if (active?.pc !== pc) return;
        incoming.addTrack(track);
        setRemote(incoming);
      };
      pc.onconnectionstatechange = () => {
        if (active?.pc !== pc) return;
        if (pc.connectionState === "connected") setStatus("Connected");
        if (pc.connectionState === "disconnected") setStatus("Media interrupted · Reconnecting…");
        if (pc.connectionState === "failed") failed(pc);
      };
      pc.onicecandidate = ({ candidate }) => {
        if (candidate && active?.pc === pc) socket.emit("ice-candidate", { roomId, candidate: candidate.toJSON() });
      };
      try {
        media.getTracks().forEach(track => pc.addTrack(track, media!));
        if (type === "send-offer") {
          await pc.setLocalDescription(await pc.createOffer());
          if (active?.pc === pc) socket.emit("offer", { roomId, sdp: pc.localDescription?.sdp });
        }
      } catch { failed(pc); }
    }
    type Description = { roomId: string; sdp: string };
    async function describe(type: RTCSdpType, { roomId, sdp }: Description) {
      const call = active;
      if (!call || call.id !== roomId) return;
      try {
        await call.pc.setRemoteDescription({ type, sdp });
        for (const candidate of call.ice.splice(0)) await call.pc.addIceCandidate(candidate);
        if (type === "offer") {
          await call.pc.setLocalDescription(await call.pc.createAnswer());
          if (active === call) socket.emit("answer", { roomId, sdp: call.pc.localDescription?.sdp });
        }
      } catch { failed(call.pc); }
    }
    const offer = (msg: Description) => describe("offer", msg);
    const answer = (msg: Description) => describe("answer", msg);
    function ice({ roomId, candidate }: { roomId: string; candidate: RTCIceCandidateInit }) {
      const call = active;
      if (!call || call.id !== roomId) return;
      if (call.pc.remoteDescription) void call.pc.addIceCandidate(candidate).catch(() => failed(call.pc));
      else call.ice.push(candidate);
    }
    function left({ roomId }: { roomId: string }) {
      if (active?.id !== roomId) return;
      reset();
      setStatus("Your stranger left · Looking for someone new…");
    }
    skip.current = () => {
      if (!active) return;
      socket.emit("skip", { roomId: active.id });
      reset();
      setStatus("Looking for a new stranger…");
    };
    socket.on("connect", join).on("disconnect", disconnected).on("new-room", match)
      .on("offer", offer).on("answer", answer).on("ice-candidate", ice).on("peer-left", left);
    // Defer capture past React StrictMode's setup/cleanup probe.
    queueMicrotask(async () => {
      if (closed) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (closed) { stream.getTracks().forEach(track => track.stop()); return; }
        media = stream;
        setLocal(stream);
        if (!socket.connected) setStatus("Connecting to the room server…");
        join();
      } catch {
        if (!closed) setStatus("Camera or microphone unavailable. Check your browser permissions and devices, then leave and rejoin.");
      }
    });
    return () => {
      closed = true;
      socket.off("connect", join).off("disconnect", disconnected).off("new-room", match)
        .off("offer", offer).off("answer", answer).off("ice-candidate", ice).off("peer-left", left);
      if (socket.connected && media) socket.emit("leave_room", { name });
      reset();
      media?.getTracks().forEach(track => track.stop());
      setLocal(null);
    };
  }, [name]);

  if (!name) return <Navigate to="/" replace />;
  return <main className="studio room">
    <header><Link className="brand" to="/">tigly<span>●</span></Link><Link className="action" to="/">Leave room</Link></header>
    <h1>Live room.</h1><p role="status">{status}</p>
    <div className="feeds"><VideoCard stream={local} muted label={name + " · You"} />
      <VideoCard stream={remote} label="Stranger" /></div>
    <div className="controls"><ControlCard localStream={local} />
      <button className="action yellow" disabled={!matched} onClick={() => skip.current()}>Skip stranger →</button></div>
  </main>;
}
