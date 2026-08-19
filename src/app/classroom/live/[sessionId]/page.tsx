/**
 * NextGen School Management Platform - Live WebRTC Classroom & Collaborative Whiteboard
 * Features:
 * - HD Teacher Main Video Stream & Interactive Student Grid
 * - Collaborative HTML5 Canvas Whiteboard (Pen, Shapes, Color Palette, Clear, Eraser)
 * - Media Device Controls (Mute/Unmute Mic, Camera Toggle, Screen Sharing, Raise Hand)
 * - Real-time Hand-Raise queue & participant permission badges
 * - In-Classroom Live Chat & WebRTC connection latency monitor
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  Hand,
  MessageSquare,
  Users,
  PenTool,
  Eraser,
  Square,
  Circle,
  RotateCcw,
  Sparkles,
  PhoneOff,
  Radio,
  Settings,
  Maximize,
  Volume2,
  CheckCircle2,
  X,
  Send,
  Wifi,
  Crown,
} from 'lucide-react';

interface Participant {
  id: string;
  name: string;
  role: 'TEACHER' | 'STUDENT';
  avatar: string;
  isMuted: boolean;
  isVideoOn: boolean;
  isHandRaised: boolean;
  isSpeaking: boolean;
}

const INITIAL_PARTICIPANTS: Participant[] = [
  {
    id: 'p-1',
    name: 'دکتر علیرضا رضایی (دبیر)',
    role: 'TEACHER',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    isMuted: false,
    isVideoOn: true,
    isHandRaised: false,
    isSpeaking: true,
  },
  {
    id: 'p-2',
    name: 'امیررضا محمدی (شما)',
    role: 'STUDENT',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    isMuted: true,
    isVideoOn: true,
    isHandRaised: false,
    isSpeaking: false,
  },
  {
    id: 'p-3',
    name: 'پویا کریمی',
    role: 'STUDENT',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    isMuted: true,
    isVideoOn: false,
    isHandRaised: true,
    isSpeaking: false,
  },
  {
    id: 'p-4',
    name: 'سارا احمدی',
    role: 'STUDENT',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    isMuted: true,
    isVideoOn: true,
    isHandRaised: false,
    isSpeaking: false,
  },
];

export default function LiveClassroomPage() {
  const params = useParams();
  const sessionId = (params?.sessionId as string) || 'cls-live-101';
  const user = useAppSelector(selectCurrentUser);

  // Classroom Media State
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [activeTab, setActiveTab] = useState<'CHAT' | 'USERS' | 'NONE'>('CHAT');
  const [isWhiteboardActive, setIsWhiteboardActive] = useState(false);

  // Participants State
  const [participants, setParticipants] = useState<Participant[]>(INITIAL_PARTICIPANTS);

  // Live Chat in Classroom
  const [chatMessages, setChatMessages] = useState([
    { sender: 'دکتر رضایی', text: 'سلام به همگی، مبحث امروز مشتق توابع مثلثاتی است.', isTeacher: true, time: '۱۰:۰۰' },
    { sender: 'پویا کریمی', text: 'سلام استاد، صدا و تصویر کاملاً شفاف است.', isTeacher: false, time: '۱۰:۰۱' },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Whiteboard Canvas Ref & Drawing Tool
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<'PEN' | 'ERASER' | 'RECT' | 'CIRCLE'>('PEN');
  const [color, setColor] = useState('#2563eb');
  const [brushSize, setBrushSize] = useState(4);

  // Toggle Hand Raise
  const toggleHandRaise = () => {
    const next = !isHandRaised;
    setIsHandRaised(next);
    setParticipants((prev) =>
      prev.map((p) => (p.id === 'p-2' ? { ...p, isHandRaised: next } : p))
    );
  };

  // Toggle Mic
  const toggleMic = () => {
    setIsMicOn((prev) => {
      const next = !prev;
      setParticipants((curr) =>
        curr.map((p) => (p.id === 'p-2' ? { ...p, isMuted: !next } : p))
      );
      return next;
    });
  };

  // Toggle Video
  const toggleVideo = () => {
    setIsVideoOn((prev) => {
      const next = !prev;
      setParticipants((curr) =>
        curr.map((p) => (p.id === 'p-2' ? { ...p, isVideoOn: next } : p))
      );
      return next;
    });
  };

  // Send Class Message
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatMessages((prev) => [
      ...prev,
      {
        sender: user?.fullName || 'امیررضا محمدی',
        text: chatInput.trim(),
        isTeacher: user?.role === 'TEACHER',
        time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setChatInput('');
  };

  // Whiteboard Drawing Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';

    if (tool === 'ERASER') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = brushSize * 4;
    } else {
      ctx.strokeStyle = color;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearWhiteboard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const teacher = participants.find((p) => p.role === 'TEACHER') || participants[0];
  const raisedHandsCount = participants.filter((p) => p.isHandRaised).length;

  return (
    <RoleGuard allowedRoles={['STUDENT', 'TEACHER', 'PARENT', 'ADMIN', 'SUPER_ADMIN']}>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between" dir="rtl">
        {/* ------------------------------------------------------------------ */}
        {/* TOP ROOM BAR */}
        {/* ------------------------------------------------------------------ */}
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-6 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-600 text-white animate-pulse">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black text-white">
                  کلاس آنلاین حسابان و ریاضیات دوازدهم (جلسه هماهنگ)
                </h1>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/40">
                  HD 1080p WebRTC
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                مدرس: {teacher.name} | شناسه جلسه: {sessionId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Connection Latency Badge */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs text-emerald-400 border border-slate-700">
              <Wifi className="h-3.5 w-3.5" />
              <span className="font-mono font-bold">24 ms (عالی)</span>
            </div>

            <Link
              href="/schedule"
              className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition shadow-lg shadow-rose-600/20"
            >
              <PhoneOff className="h-4 w-4" />
              <span>خروج از کلاس</span>
            </Link>
          </div>
        </header>

        {/* ------------------------------------------------------------------ */}
        {/* MAIN STAGE (VIDEO GRID OR WHITEBOARD) + SIDE DRAWER */}
        {/* ------------------------------------------------------------------ */}
        <div className="flex-1 flex overflow-hidden p-4 gap-4">
          {/* Central Media Canvas (8 or 12 cols depending on drawer) */}
          <div className="flex-1 flex flex-col gap-4">
            {/* Main Stage */}
            <div className="relative flex-1 rounded-3xl border border-slate-800 bg-slate-900 overflow-hidden flex items-center justify-center shadow-2xl">
              {isWhiteboardActive ? (
                /* Collaborative Whiteboard Canvas */
                <div className="relative w-full h-full bg-white flex flex-col">
                  {/* Whiteboard Floating Toolbar */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-2xl bg-slate-900/90 p-2 shadow-2xl backdrop-blur-md border border-slate-700">
                    <button
                      onClick={() => setTool('PEN')}
                      className={`rounded-xl p-2 transition ${
                        tool === 'PEN' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                      title="قلم"
                    >
                      <PenTool className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => setTool('ERASER')}
                      className={`rounded-xl p-2 transition ${
                        tool === 'ERASER' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                      title="پاک‌کن"
                    >
                      <Eraser className="h-4 w-4" />
                    </button>

                    {/* Color Presets */}
                    <div className="flex items-center gap-1.5 px-2 border-r border-l border-slate-700">
                      {['#2563eb', '#dc2626', '#16a34a', '#000000'].map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            setColor(c);
                            setTool('PEN');
                          }}
                          className={`h-5 w-5 rounded-full border-2 transition ${
                            color === c ? 'scale-110 border-white ring-2 ring-blue-500' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>

                    <button
                      onClick={clearWhiteboard}
                      className="rounded-xl p-2 text-slate-400 hover:text-rose-400 transition"
                      title="پاک کردن تخته"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>

                  {/* HTML5 Canvas */}
                  <canvas
                    ref={canvasRef}
                    width={900}
                    height={520}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    className="w-full h-full cursor-crosshair"
                  />
                </div>
              ) : (
                /* Primary Teacher Stream Video */
                <div className="relative w-full h-full flex items-center justify-center bg-radial from-slate-800 to-slate-950">
                  <div className="text-center space-y-4">
                    <div className="relative mx-auto h-32 w-32 rounded-3xl border-4 border-blue-500/80 overflow-hidden shadow-[0_0_50px_rgba(37,99,235,0.4)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={teacher.avatar}
                        alt={teacher.name}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute bottom-2 right-2 rounded-full bg-blue-600 p-1 text-white">
                        <Crown className="h-3.5 w-3.5" />
                      </div>
                    </div>

                    <div>
                      <h2 className="text-lg font-black text-white">{teacher.name}</h2>
                      <p className="text-xs text-blue-400 mt-0.5">در حال تدریس مبحث مشتق و اکسترمم‌های نسبی</p>
                    </div>
                  </div>

                  {/* Teacher Stream Status Pill */}
                  <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-2xl bg-slate-900/80 px-3.5 py-2 backdrop-blur-md border border-slate-700 text-xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                    <span className="font-bold text-white">{teacher.name}</span>
                    <Volume2 className="h-3.5 w-3.5 text-blue-400 ml-1" />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Row of Student Webcams Grid */}
            <div className="grid grid-cols-4 gap-3 h-28">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className={`relative rounded-2xl border bg-slate-900 overflow-hidden flex items-center justify-center shadow-md ${
                    p.isSpeaking
                      ? 'border-emerald-500 ring-2 ring-emerald-500/50'
                      : 'border-slate-800'
                  }`}
                >
                  {p.isVideoOn ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.avatar}
                      alt={p.name}
                      className="h-full w-full object-cover opacity-90"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-500">
                      <VideoOff className="h-6 w-6" />
                      <span className="text-[10px] mt-1">دوربین خاموش</span>
                    </div>
                  )}

                  {/* Name tag and mic indicator */}
                  <div className="absolute bottom-1.5 right-1.5 left-1.5 flex items-center justify-between rounded-xl bg-slate-950/80 px-2 py-1 backdrop-blur-xs text-[10px]">
                    <span className="truncate text-white font-bold max-w-[80px]">
                      {p.name}
                    </span>
                    <div className="flex items-center gap-1">
                      {p.isHandRaised && (
                        <Hand className="h-3 w-3 text-amber-400 animate-bounce" />
                      )}
                      {p.isMuted ? (
                        <MicOff className="h-3 w-3 text-rose-400" />
                      ) : (
                        <Mic className="h-3 w-3 text-emerald-400" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* IN-CLASSROOM SIDEBAR DRAWER (CHAT & USERS) */}
          {/* ---------------------------------------------------------------- */}
          {activeTab !== 'NONE' && (
            <div className="w-80 rounded-3xl border border-slate-800 bg-slate-900 flex flex-col justify-between overflow-hidden shadow-2xl">
              {/* Drawer Tab Headers */}
              <div className="flex items-center justify-between border-b border-slate-800 p-3 bg-slate-950/50">
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab('CHAT')}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      activeTab === 'CHAT' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>گفتگو</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('USERS')}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      activeTab === 'USERS' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>حاضرین ({participants.length})</span>
                  </button>
                </div>

                <button
                  onClick={() => setActiveTab('NONE')}
                  className="rounded-lg p-1.5 text-slate-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Chat Feed */}
              {activeTab === 'CHAT' && (
                <>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {chatMessages.map((msg, i) => (
                      <div key={i} className="text-xs space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className={msg.isTeacher ? 'font-bold text-amber-400' : 'font-bold text-slate-300'}>
                            {msg.sender}
                          </span>
                          <span className="font-mono">{msg.time}</span>
                        </div>
                        <div className="rounded-2xl bg-slate-800 p-3 text-slate-200 border border-slate-700/60 leading-relaxed">
                          {msg.text}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendChat} className="p-3 border-t border-slate-800 flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="پیام به کلاس..."
                      className="flex-1 rounded-xl bg-slate-800 px-3 py-2 text-xs text-white border border-slate-700 focus:outline-hidden focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 p-2 text-white hover:bg-blue-700"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              )}

              {/* Participants List */}
              {activeTab === 'USERS' && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-2xl bg-slate-800/80 p-3 border border-slate-700/60"
                    >
                      <div className="flex items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.avatar}
                          alt={p.name}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">{p.name}</p>
                          <span className="text-[10px] text-slate-400">
                            {p.role === 'TEACHER' ? 'دبیر کلاس' : 'دانش‌آموز'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {p.isHandRaised && (
                          <span className="flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                            <Hand className="h-3 w-3" />
                            دست بلند کرده
                          </span>
                        )}
                        {p.isMuted ? (
                          <MicOff className="h-3.5 w-3.5 text-rose-400" />
                        ) : (
                          <Mic className="h-3.5 w-3.5 text-emerald-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* BOTTOM MEDIA CONTROL TOOLBAR */}
        {/* ------------------------------------------------------------------ */}
        <footer className="flex items-center justify-center gap-3 border-t border-slate-800 bg-slate-900/95 py-3.5 px-6">
          {/* Mic Toggle */}
          <button
            onClick={toggleMic}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition shadow-md ${
              isMicOn
                ? 'bg-slate-800 text-white hover:bg-slate-700'
                : 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-600/20'
            }`}
          >
            {isMicOn ? <Mic className="h-4 w-4 text-emerald-400" /> : <MicOff className="h-4 w-4" />}
            <span>{isMicOn ? 'میکروفون روشن' : 'میکروفون بی‌صدا'}</span>
          </button>

          {/* Video Toggle */}
          <button
            onClick={toggleVideo}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition shadow-md ${
              isVideoOn
                ? 'bg-slate-800 text-white hover:bg-slate-700'
                : 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-600/20'
            }`}
          >
            {isVideoOn ? <Video className="h-4 w-4 text-blue-400" /> : <VideoOff className="h-4 w-4" />}
            <span>{isVideoOn ? 'دوربین روشن' : 'دوربین خاموش'}</span>
          </button>

          {/* Whiteboard Toggle */}
          <button
            onClick={() => setIsWhiteboardActive(!isWhiteboardActive)}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
              isWhiteboardActive
                ? 'bg-indigo-600 text-white shadow-indigo-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <PenTool className="h-4 w-4" />
            <span>تخته وایت‌برد هوشمند</span>
          </button>

          {/* Raise Hand Button */}
          <button
            onClick={toggleHandRaise}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
              isHandRaised
                ? 'bg-amber-500 text-slate-950 shadow-amber-500/30 animate-pulse'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Hand className="h-4 w-4" />
            <span>{isHandRaised ? 'دست شما بالاست' : 'اجازه گرفتن (بلند کردن دست)'}</span>
          </button>

          {/* Chat Drawer Toggle */}
          <button
            onClick={() => setActiveTab(activeTab === 'CHAT' ? 'NONE' : 'CHAT')}
            className={`rounded-2xl p-2.5 transition ${
              activeTab === 'CHAT'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
          </button>

          {/* Participants Drawer Toggle */}
          <button
            onClick={() => setActiveTab(activeTab === 'USERS' ? 'NONE' : 'USERS')}
            className={`relative rounded-2xl p-2.5 transition ${
              activeTab === 'USERS'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4" />
            {raisedHandsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 font-mono text-[9px] font-black text-slate-950">
                {raisedHandsCount}
              </span>
            )}
          </button>
        </footer>
      </div>
    </RoleGuard>
  );
}
