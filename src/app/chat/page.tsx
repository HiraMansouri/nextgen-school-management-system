/**
 * NextGen School Management Platform - Real-Time In-App Messenger
 * Features:
 * - Dual-panel responsive layout (Rooms / Channels list + Active Chat Screen)
 * - Channel types: Direct Teacher, Class Group, Announcement Channel
 * - Strict "One-Way Channel Guard": Disables message composer for Students & Parents in Announcement channels
 * - Real-time typing indicators, read receipts (تیک دوم و آبی), attachment sending simulation
 * - Persian text formatting, search filter by name/subject
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import { useAppSelector } from '@/src/store';
import { selectCurrentUser } from '@/src/store/slices/authSlice';
import { ChatRoom, ChatMessage } from '@/src/types/portal';
import {
  MessageSquare,
  Send,
  Paperclip,
  Search,
  Users,
  Megaphone,
  User,
  Check,
  CheckCheck,
  Clock,
  Lock,
  Sparkles,
  FileText,
  Smile,
  MoreVertical,
  ChevronRight,
  Shield,
  Radio,
} from 'lucide-react';

const MOCK_CHAT_ROOMS: ChatRoom[] = [
  {
    id: 'room-1',
    name: 'کانال رسمی اطلاع‌رسانی دبیرستان نیکان',
    type: 'ANNOUNCEMENT_CHANNEL',
    avatar: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=120&auto=format&fit=crop&q=80',
    unreadCount: 2,
    lastMessage: {
      id: 'm101',
      senderId: 'admin-1',
      senderName: 'معاونت آموزشی دبیرستان',
      senderRole: 'ADMIN',
      content: 'برنامه امتحانات میان‌ترم دی‌ماه در سامانه بارگذاری گردید.',
      timestamp: '۱۰:۳۰',
      isDelivered: true,
      isRead: false,
    },
  },
  {
    id: 'room-2',
    name: 'گروه درسی کلاس ۱۲-الف (حسابان و فیزیک)',
    type: 'CLASS_GROUP',
    avatar: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=120&auto=format&fit=crop&q=80',
    unreadCount: 0,
    lastMessage: {
      id: 'm201',
      senderId: 'teacher-1',
      senderName: 'دکتر علیرضا رضایی',
      senderRole: 'TEACHER',
      content: 'فایل جزوه تکمیلی مشتق و انتگرال در پورتال تکالیف قرار گرفت.',
      timestamp: 'دیروز',
      isDelivered: true,
      isRead: true,
    },
  },
  {
    id: 'room-3',
    name: 'دکتر علیرضا رضایی (دبیر حسابان)',
    type: 'DIRECT_TEACHER',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    unreadCount: 0,
    lastMessage: {
      id: 'm301',
      senderId: 'teacher-1',
      senderName: 'دکتر رضایی',
      senderRole: 'TEACHER',
      content: 'سلام و وقت بخیر، گزارش پیشرفت تحصیلی دانش‌آموز عالی است.',
      timestamp: '۲ روز پیش',
      isDelivered: true,
      isRead: true,
    },
  },
];

const INITIAL_MESSAGES: Record<string, ChatMessage[]> = {
  'room-1': [
    {
      id: 'm100',
      senderId: 'admin-1',
      senderName: 'دفتر ریاست دبیرستان نیکان',
      senderRole: 'ADMIN',
      content: 'با سلام و احترام، به استحضار اولیا و دانش‌آموزان گرامی می‌رساند جلسه آموزش خانواده روز چهارشنبه برگزار می‌گردد.',
      timestamp: '۰۸:۴۵',
      isDelivered: true,
      isRead: true,
    },
    {
      id: 'm101',
      senderId: 'admin-2',
      senderName: 'معاونت آموزشی دبیرستان',
      senderRole: 'ADMIN',
      content: 'برنامه امتحانات میان‌ترم دی‌ماه در سامانه بارگذاری گردید. لطفاً فایل پیوست را مطالعه فرمایید.',
      timestamp: '۱۰:۳۰',
      isDelivered: true,
      isRead: false,
    },
  ],
  'room-2': [
    {
      id: 'm200',
      senderId: 'student-2',
      senderName: 'پویا کریمی',
      senderRole: 'STUDENT',
      content: 'استاد رضایی، سوال ۵ تمرین دوره تناوب نیاز به توضیح بیشتر دارد.',
      timestamp: '۱۶:۲۰',
      isDelivered: true,
      isRead: true,
    },
    {
      id: 'm201',
      senderId: 'teacher-1',
      senderName: 'دکتر علیرضا رضایی',
      senderRole: 'TEACHER',
      content: 'فایل جزوه تکمیلی مشتق و انتگرال در پورتال تکالیف قرار گرفت. در کلاس فردا حل خواهد شد.',
      timestamp: '۱۶:۳۵',
      isDelivered: true,
      isRead: true,
    },
  ],
  'room-3': [
    {
      id: 'm300',
      senderId: 'parent-1',
      senderName: 'ولی دانش‌آموز محمدی',
      senderRole: 'PARENT',
      content: 'سلام استاد رضایی، وقت بخیر. آیا برای درس حسابان نیاز به کتاب تست مکمل هست؟',
      timestamp: '۱۰:۱۵',
      isDelivered: true,
      isRead: true,
    },
    {
      id: 'm301',
      senderId: 'teacher-1',
      senderName: 'دکتر رضایی',
      senderRole: 'TEACHER',
      content: 'سلام و وقت بخیر، گزارش پیشرفت تحصیلی دانش‌آموز عالی است. کتاب بنفش کانون کاملاً کافی و استاندارد است.',
      timestamp: '۱۰:۴۰',
      isDelivered: true,
      isRead: true,
    },
  ],
};

export default function RealTimeChatPage() {
  const user = useAppSelector(selectCurrentUser);
  const [rooms] = useState<ChatRoom[]>(MOCK_CHAT_ROOMS);
  const [activeRoomId, setActiveRoomId] = useState<string>('room-2');
  const [messagesMap, setMessagesMap] = useState<Record<string, ChatMessage[]>>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];
  const currentMessages = messagesMap[activeRoomId] || [];

  // One-Way Channel Guard
  // Only ADMIN or SUPER_ADMIN or TEACHER can post in announcement channels
  const isOneWayAnnouncement =
    activeRoom.type === 'ANNOUNCEMENT_CHANNEL' &&
    (user?.role === 'STUDENT' || user?.role === 'PARENT');

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesMap, activeRoomId]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isOneWayAnnouncement) return;

    const newMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      senderId: user?.id || 'current-user',
      senderName: user?.fullName || 'کاربر جاری',
      senderRole: user?.role || 'STUDENT',
      content: inputText.trim(),
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      isDelivered: true,
      isRead: false,
    };

    setMessagesMap((prev) => ({
      ...prev,
      [activeRoomId]: [...(prev[activeRoomId] || []), newMsg],
    }));
    setInputText('');

    // Simulate instant teacher reply in direct room
    if (activeRoom.type === 'DIRECT_TEACHER') {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const replyMsg: ChatMessage = {
          id: 'reply-' + Date.now(),
          senderId: 'teacher-1',
          senderName: 'دکتر علیرضا رضایی',
          senderRole: 'TEACHER',
          content: 'پیام شما دریافت شد. در اسرع وقت بررسی و پاسخ داده می‌شود.',
          timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
          isDelivered: true,
          isRead: true,
        };
        setMessagesMap((prev) => ({
          ...prev,
          [activeRoomId]: [...(prev[activeRoomId] || []), replyMsg],
        }));
      }, 1800);
    }
  };

  const filteredRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'TEACHER', 'ADMIN', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="پیام‌رسان یکپارچه و کانال‌های ارتباطی مدرسه"
        pageSubtitle="ارتباط امن و بی‌درنگ میان دانش‌آموزان، اولیا، دبیران و کادر اجرایی آموزشگاه"
      >
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-210px)] min-h-[550px]">
          {/* ---------------------------------------------------------------- */}
          {/* ROOMS / CONVERSATIONS SIDEBAR (4 cols) */}
          {/* ---------------------------------------------------------------- */}
          <div className="md:col-span-4 border-l border-slate-200 flex flex-col bg-slate-50/50">
            {/* Search Filter Header */}
            <div className="p-4 border-b border-slate-200 bg-white">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی گروه، کانال یا دبیر..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-4 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            {/* Room List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
              {filteredRooms.map((room) => {
                const isActive = room.id === activeRoomId;
                return (
                  <div
                    key={room.id}
                    onClick={() => setActiveRoomId(room.id)}
                    className={`flex items-center gap-3 cursor-pointer rounded-2xl p-3 transition ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {/* Icon / Avatar */}
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        isActive
                          ? 'bg-blue-700 text-white'
                          : room.type === 'ANNOUNCEMENT_CHANNEL'
                          ? 'bg-amber-100 text-amber-700'
                          : room.type === 'CLASS_GROUP'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {room.type === 'ANNOUNCEMENT_CHANNEL' && <Megaphone className="h-5 w-5" />}
                      {room.type === 'CLASS_GROUP' && <Users className="h-5 w-5" />}
                      {room.type === 'DIRECT_TEACHER' && <User className="h-5 w-5" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4
                          className={`truncate text-xs font-bold ${
                            isActive ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {room.name}
                        </h4>
                        <span
                          className={`text-[10px] font-mono shrink-0 ml-1 ${
                            isActive ? 'text-blue-200' : 'text-slate-400'
                          }`}
                        >
                          {room.lastMessage?.timestamp}
                        </span>
                      </div>
                      <p
                        className={`truncate text-[11px] mt-0.5 ${
                          isActive ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {room.lastMessage?.content}
                      </p>
                    </div>

                    {room.unreadCount > 0 && !isActive && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white font-mono">
                        {room.unreadCount}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* ACTIVE CHAT SCREEN (8 cols) */}
          {/* ---------------------------------------------------------------- */}
          <div className="md:col-span-8 flex flex-col justify-between bg-slate-100/40">
            {/* Active Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3.5 shadow-2xs">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                    activeRoom.type === 'ANNOUNCEMENT_CHANNEL'
                      ? 'bg-amber-100 text-amber-700'
                      : activeRoom.type === 'CLASS_GROUP'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {activeRoom.type === 'ANNOUNCEMENT_CHANNEL' && <Megaphone className="h-5 w-5" />}
                  {activeRoom.type === 'CLASS_GROUP' && <Users className="h-5 w-5" />}
                  {activeRoom.type === 'DIRECT_TEACHER' && <User className="h-5 w-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">{activeRoom.name}</h3>
                  <p className="text-[11px] text-slate-500">
                    {activeRoom.type === 'ANNOUNCEMENT_CHANNEL'
                      ? 'کانال رسمی مدرسه (فقط ادمین‌ها)'
                      : activeRoom.type === 'CLASS_GROUP'
                      ? '۳۲ دانش‌آموز و ۵ دبیر'
                      : 'پاسخگویی در ساعات اداری'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-slate-400">
                <Radio className="h-4 w-4 text-emerald-500 animate-pulse" />
                <span className="text-[11px] text-emerald-700 font-bold">برخط (Live)</span>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {currentMessages.map((msg) => {
                const isMe = msg.senderId === user?.id || msg.senderRole === user?.role;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    {/* Sender Tag */}
                    <span className="text-[10px] font-bold text-slate-400 mb-1 px-1">
                      {msg.senderName} ({msg.senderRole === 'TEACHER' ? 'دبیر' : msg.senderRole === 'ADMIN' ? 'مدیریت' : msg.senderRole === 'PARENT' ? 'ولی' : 'دانش‌آموز'})
                    </span>

                    {/* Bubble */}
                    <div
                      className={`relative max-w-lg rounded-3xl p-4 shadow-xs text-xs leading-relaxed ${
                        isMe
                          ? 'bg-blue-600 text-white rounded-bl-sm'
                          : 'bg-white text-slate-900 border border-slate-200/80 rounded-br-sm'
                      }`}
                    >
                      <p>{msg.content}</p>

                      {/* Timestamp & Read Status */}
                      <div
                        className={`mt-2 flex items-center justify-end gap-1 text-[10px] font-mono ${
                          isMe ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      >
                        <span>{msg.timestamp}</span>
                        {isMe && (
                          <CheckCheck
                            className={`h-3.5 w-3.5 ${
                              msg.isRead ? 'text-sky-300' : 'text-blue-300'
                            }`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-center gap-2 rounded-2xl bg-white border border-slate-200 px-4 py-2 w-max text-xs text-slate-500 shadow-2xs animate-pulse">
                  <span className="h-2 w-2 rounded-full bg-blue-600 animate-bounce" />
                  <span>دبیر در حال پاسخگویی...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* -------------------------------------------------------------- */}
            {/* BOTTOM COMPOSER OR ONE-WAY GUARD */}
            {/* -------------------------------------------------------------- */}
            {isOneWayAnnouncement ? (
              <div className="border-t border-slate-200 bg-amber-50/90 p-4 text-center text-xs font-bold text-amber-900 flex items-center justify-center gap-2">
                <Lock className="h-4 w-4 text-amber-700" />
                <span>
                  این کانال یک‌طرفه بوده و صرفاً توسط کادر مدیریت و اساتید آموزشگاه پیام‌رسانی می‌گردد.
                </span>
              </div>
            ) : (
              <form
                onSubmit={handleSendMessage}
                className="border-t border-slate-200 bg-white p-3.5 flex items-center gap-2"
              >
                <button
                  type="button"
                  className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                  title="ارسال پیوست"
                >
                  <Paperclip className="h-5 w-5" />
                </button>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="پیام خود را تایپ فرمایید..."
                  className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-hidden"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-40 transition"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </DashboardLayout>
    </RoleGuard>
  );
}
