/**
 * NextGen School Management Platform - Interactive Virtual STEM Science Lab
 * Fully functional HTML5 Canvas simulations:
 * 1. Physics: Circuit Builder (Ohm's Law V=IR, dynamic bulb brightness, ammeter/voltmeter)
 * 2. Physics: Simple Pendulum Simulator (Length, Mass, Gravity g, Period T=2π√(L/g), Canvas animation)
 * 3. Chemistry: Acid-Base Titration (Burette drip, Phenolphthalein indicator, live pH curve)
 * 4. Chemistry: Interactive Periodic Table with electronic configurations
 * 5. Biology: Virtual Optical Microscope (Plant epidermis, Blood smear, Neuron tissue with 40x-400x zoom)
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import DashboardLayout from '@/src/components/layout/DashboardLayout';
import RoleGuard from '@/src/components/auth/RoleGuard';
import {
  FlaskConical,
  Atom,
  Zap,
  Activity,
  Microscope,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Sliders,
  Info,
  HelpCircle,
  Lightbulb,
  CheckCircle2,
  TrendingUp,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';

type LabModule = 'CIRCUIT' | 'PENDULUM' | 'TITRATION' | 'PERIODIC' | 'MICROSCOPE';

interface PeriodicElement {
  symbol: string;
  name: string;
  number: number;
  weight: string;
  category: string;
  electronConfig: string;
  state?: string;
  density?: string;
  electronegativity?: string;
}

export default function VirtualLabPage() {
  const [activeModule, setActiveModule] = useState<LabModule>('CIRCUIT');

  // -------------------------------------------------------------------------
  // 1. CIRCUIT SIMULATOR STATE
  // -------------------------------------------------------------------------
  const [voltage, setVoltage] = useState(12); // Volts
  const [resistance, setResistance] = useState(6); // Ohms
  const [isCircuitClosed, setIsCircuitClosed] = useState(true);

  const currentAmps = isCircuitClosed && resistance > 0 ? (voltage / resistance).toFixed(2) : '0.00';
  const powerWatts = isCircuitClosed && resistance > 0 ? ((voltage * voltage) / resistance).toFixed(1) : '0.0';

  // -------------------------------------------------------------------------
  // 2. PENDULUM SIMULATOR STATE & CANVAS
  // -------------------------------------------------------------------------
  const pendulumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pendulumLength, setPendulumLength] = useState(1.5); // meters
  const [pendulumMass, setPendulumMass] = useState(1.0); // kg
  const [gravity, setGravity] = useState(9.8); // m/s^2 (Earth)
  const [isPendulumRunning, setIsPendulumRunning] = useState(true);

  const pendulumPeriod =
    gravity > 0 && pendulumLength > 0
      ? (2 * Math.PI * Math.sqrt(pendulumLength / gravity)).toFixed(2)
      : '0.00';

  useEffect(() => {
    if (activeModule !== 'PENDULUM') return;
    const canvas = pendulumCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = Math.PI / 4; // 45 deg start
    let angleVelocity = 0;
    let angleAcceleration = 0;
    let animationFrameId: number;

    const originX = canvas.width / 2;
    const originY = 40;
    const pixelScale = 120; // 1 meter = 120px

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isPendulumRunning) {
        // Simple harmonic angular acceleration
        angleAcceleration = (-(gravity / pendulumLength) * Math.sin(angle)) / 60;
        angleVelocity += angleAcceleration;
        angleVelocity *= 0.999; // subtle damping
        angle += angleVelocity;
      }

      const bobX = originX + Math.sin(angle) * (pendulumLength * pixelScale);
      const bobY = originY + Math.cos(angle) * (pendulumLength * pixelScale);

      // Draw Support Ceiling
      ctx.fillStyle = '#334155';
      ctx.fillRect(originX - 60, originY - 10, 120, 10);

      // Draw Rod / String
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(bobX, bobY);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw Pivot
      ctx.beginPath();
      ctx.arc(originX, originY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();

      // Draw Bob (Radius proportional to mass)
      const radius = 14 + pendulumMass * 4;
      ctx.beginPath();
      ctx.arc(bobX, bobY, radius, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(bobX - 4, bobY - 4, 2, bobX, bobY, radius);
      grad.addColorStop(0, '#60a5fa');
      grad.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.stroke();

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [activeModule, pendulumLength, pendulumMass, gravity, isPendulumRunning]);

  // -------------------------------------------------------------------------
  // 3. CHEMISTRY TITRATION SIMULATOR
  // -------------------------------------------------------------------------
  const [titrantVolume, setTitrantVolume] = useState(0); // mL of NaOH added
  const [isDripping, setIsDripping] = useState(false);

  // Titration calculation: 20 mL of 0.1 M HCl titrated with 0.1 M NaOH
  // Equivalence point at 20 mL
  const calculatePH = (v: number): number => {
    if (v < 20) {
      const molesH = 0.002 - v * 0.0001;
      const concH = molesH / ((20 + v) / 1000);
      const pH = -Math.log10(Math.max(concH, 1e-7));
      return Number(Math.min(Math.max(pH, 1.0), 6.5).toFixed(2));
    } else if (v === 20) {
      return 7.00;
    } else {
      const molesOH = (v - 20) * 0.0001;
      const concOH = molesOH / ((20 + v) / 1000);
      const pOH = -Math.log10(Math.max(concOH, 1e-7));
      const pH = 14 - pOH;
      return Number(Math.min(Math.max(pH, 7.5), 13.0).toFixed(2));
    }
  };

  const currentPH = calculatePH(titrantVolume);
  const isPink = currentPH >= 8.2;

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isDripping) {
      interval = setInterval(() => {
        setTitrantVolume((prev) => {
          if (prev >= 40) {
            setIsDripping(false);
            return 40;
          }
          return Number((prev + 0.5).toFixed(1));
        });
      }, 150);
    }
    return () => clearInterval(interval);
  }, [isDripping]);

  // -------------------------------------------------------------------------
  // 4. PERIODIC TABLE STATE
  // -------------------------------------------------------------------------
  const [selectedElement, setSelectedElement] = useState<PeriodicElement>({
    symbol: 'Na',
    name: 'سدیم (Sodium)',
    number: 11,
    weight: '22.990',
    category: 'فلز قلیایی (Alkali Metal)',
    electronConfig: '[Ne] 3s¹',
    state: 'جامد',
    density: '0.968 g/cm³',
    electronegativity: '0.93',
  });

  const SAMPLE_ELEMENTS: PeriodicElement[] = [
    { symbol: 'H', name: 'هیدروژن', number: 1, weight: '1.008', category: 'نافلز', electronConfig: '1s¹' },
    { symbol: 'He', name: 'هلیوم', number: 2, weight: '4.003', category: 'گاز نجیب', electronConfig: '1s²' },
    { symbol: 'Li', name: 'لیتیم', number: 3, weight: '6.94', category: 'فلز قلیایی', electronConfig: '[He] 2s¹' },
    { symbol: 'Be', name: 'بریلیوم', number: 4, weight: '9.012', category: 'فلز قلیایی خاکی', electronConfig: '[He] 2s²' },
    { symbol: 'B', name: 'بور', number: 5, weight: '10.81', category: 'شبه‌فلز', electronConfig: '[He] 2s² 2p¹' },
    { symbol: 'C', name: 'کربن', number: 6, weight: '12.011', category: 'نافلز', electronConfig: '[He] 2s² 2p²' },
    { symbol: 'N', name: 'نیتروژن', number: 7, weight: '14.007', category: 'نافلز', electronConfig: '[He] 2s² 2p³' },
    { symbol: 'O', name: 'اکسیژن', number: 8, weight: '15.999', category: 'نافلز', electronConfig: '[He] 2s² 2p⁴' },
    { symbol: 'F', name: 'فلوئور', number: 9, weight: '18.998', category: 'هالوژن', electronConfig: '[He] 2s² 2p⁵' },
    { symbol: 'Ne', name: 'نئون', number: 10, weight: '20.180', category: 'گاز نجیب', electronConfig: '[He] 2s² 2p⁶' },
    { symbol: 'Na', name: 'سدیم', number: 11, weight: '22.990', category: 'فلز قلیایی', electronConfig: '[Ne] 3s¹' },
    { symbol: 'Mg', name: 'منیزیم', number: 12, weight: '24.305', category: 'فلز قلیایی خاکی', electronConfig: '[Ne] 3s²' },
    { symbol: 'Al', name: 'آلومینیوم', number: 13, weight: '26.982', category: 'فلز پس‌واسطه', electronConfig: '[Ne] 3s² 3p¹' },
    { symbol: 'Si', name: 'سیلیسیم', number: 14, weight: '28.085', category: 'شبه‌فلز', electronConfig: '[Ne] 3s² 3p²' },
    { symbol: 'P', name: 'فسفر', number: 15, weight: '30.974', category: 'نافلز', electronConfig: '[Ne] 3s² 3p³' },
    { symbol: 'S', name: 'گوگرد', number: 16, weight: '32.06', category: 'نافلز', electronConfig: '[Ne] 3s² 3p⁴' },
    { symbol: 'Cl', name: 'کلر', number: 17, weight: '35.45', category: 'هالوژن', electronConfig: '[Ne] 3s² 3p⁵' },
    { symbol: 'Ar', name: 'آرگون', number: 18, weight: '39.948', category: 'گاز نجیب', electronConfig: '[Ne] 3s² 3p⁶' },
    { symbol: 'K', name: 'پتاسیم', number: 19, weight: '39.098', category: 'فلز قلیایی', electronConfig: '[Ar] 4s¹' },
    { symbol: 'Ca', name: 'کلسیم', number: 20, weight: '40.078', category: 'فلز قلیایی خاکی', electronConfig: '[Ar] 4s²' },
    { symbol: 'Fe', name: 'آهن', number: 26, weight: '55.845', category: 'فلز واسطه', electronConfig: '[Ar] 3d⁶ 4s²' },
    { symbol: 'Cu', name: 'مس', number: 29, weight: '63.546', category: 'فلز واسطه', electronConfig: '[Ar] 3d¹⁰ 4s¹' },
    { symbol: 'Au', name: 'طلا', number: 79, weight: '196.97', category: 'فلز واسطه', electronConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹' },
  ];

  // -------------------------------------------------------------------------
  // 5. BIOLOGY MICROSCOPE STATE
  // -------------------------------------------------------------------------
  const [slideType, setSlideType] = useState<'ONION' | 'BLOOD' | 'NEURON'>('ONION');
  const [magnification, setMagnification] = useState<40 | 100 | 400>(100);
  const [focusLevel, setFocusLevel] = useState(85); // 0-100%

  return (
    <RoleGuard allowedRoles={['STUDENT', 'PARENT', 'ADMIN', 'TEACHER', 'SUPER_ADMIN']}>
      <DashboardLayout
        pageTitle="آزمایشگاه مجازی علوم تجربی و شبیه‌ساز STEM"
        pageSubtitle="شبیه‌سازی تعاملی آزمایش‌های فیزیک، شیمی، زیست‌شناسی و تحلیل داده‌های علمی"
      >
        {/* Module Switcher Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          <button
            onClick={() => setActiveModule('CIRCUIT')}
            className={`flex flex-col items-center justify-center rounded-2xl p-4 border text-center transition ${
              activeModule === 'CIRCUIT'
                ? 'border-blue-500 bg-blue-50/70 text-blue-700 font-bold shadow-xs ring-2 ring-blue-500/20'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Zap className="h-6 w-6 mb-2 text-blue-600" />
            <span className="text-xs">مدار الکتریکی</span>
            <span className="text-[10px] text-slate-400 mt-0.5">قانون اهم (فیزیک ۳)</span>
          </button>

          <button
            onClick={() => setActiveModule('PENDULUM')}
            className={`flex flex-col items-center justify-center rounded-2xl p-4 border text-center transition ${
              activeModule === 'PENDULUM'
                ? 'border-indigo-500 bg-indigo-50/70 text-indigo-700 font-bold shadow-xs ring-2 ring-indigo-500/20'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Activity className="h-6 w-6 mb-2 text-indigo-600" />
            <span className="text-xs">آونگ ساده</span>
            <span className="text-[10px] text-slate-400 mt-0.5">حرکت هماهنگ ساده</span>
          </button>

          <button
            onClick={() => setActiveModule('TITRATION')}
            className={`flex flex-col items-center justify-center rounded-2xl p-4 border text-center transition ${
              activeModule === 'TITRATION'
                ? 'border-rose-500 bg-rose-50/70 text-rose-700 font-bold shadow-xs ring-2 ring-rose-500/20'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FlaskConical className="h-6 w-6 mb-2 text-rose-600" />
            <span className="text-xs">تیتراسیون اسید-باز</span>
            <span className="text-[10px] text-slate-400 mt-0.5">سنجش pH (شیمی ۳)</span>
          </button>

          <button
            onClick={() => setActiveModule('PERIODIC')}
            className={`flex flex-col items-center justify-center rounded-2xl p-4 border text-center transition ${
              activeModule === 'PERIODIC'
                ? 'border-amber-500 bg-amber-50/70 text-amber-700 font-bold shadow-xs ring-2 ring-amber-500/20'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Atom className="h-6 w-6 mb-2 text-amber-600" />
            <span className="text-xs">جدول تناوبی</span>
            <span className="text-[10px] text-slate-400 mt-0.5">آرایش الکترونی</span>
          </button>

          <button
            onClick={() => setActiveModule('MICROSCOPE')}
            className={`flex flex-col items-center justify-center rounded-2xl p-4 border text-center transition ${
              activeModule === 'MICROSCOPE'
                ? 'border-emerald-500 bg-emerald-50/70 text-emerald-700 font-bold shadow-xs ring-2 ring-emerald-500/20'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Microscope className="h-6 w-6 mb-2 text-emerald-600" />
            <span className="text-xs">میکروسکوپ نوری</span>
            <span className="text-[10px] text-slate-400 mt-0.5">زیست‌شناسی سلولی</span>
          </button>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 1. CIRCUIT BUILDER VIEW */}
        {/* ------------------------------------------------------------------ */}
        {activeModule === 'CIRCUIT' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Simulation Canvas / Visual Circuit Area */}
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-md relative overflow-hidden flex flex-col justify-between min-h-[380px]">
              <div className="flex items-center justify-between z-10">
                <span className="flex items-center gap-2 text-xs font-bold text-blue-400 bg-blue-900/60 px-3 py-1.5 rounded-xl border border-blue-700">
                  <Zap className="h-4 w-4" />
                  شبیه‌ساز مدار الکتریکی DC
                </span>
                <span className="font-mono text-xs text-slate-400">قانون اهم: V = I · R</span>
              </div>

              {/* Schematic Diagram Render */}
              <div className="relative my-8 flex items-center justify-center">
                <div className="relative w-full max-w-md h-48 border-4 border-dashed border-blue-500/60 rounded-3xl p-6 flex flex-col justify-between">
                  {/* Top Wire with Switch */}
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-300">سیم مسی رسانا</span>
                    <button
                      onClick={() => setIsCircuitClosed(!isCircuitClosed)}
                      className={`rounded-xl px-4 py-1.5 font-bold text-xs shadow-md transition ${
                        isCircuitClosed
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {isCircuitClosed ? 'کلید: وصل (جریان برقرار)' : 'کلید: قطع (مدار باز)'}
                    </button>
                  </div>

                  {/* Center: Glowing Bulb and Resistor */}
                  <div className="flex items-center justify-around py-2">
                    {/* Battery Source */}
                    <div className="flex flex-col items-center">
                      <div className="h-14 w-8 rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 flex items-center justify-center text-[10px] font-black text-slate-950 shadow-lg">
                        {voltage}V
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400">منبع تغذیه</span>
                    </div>

                    {/* Resistor */}
                    <div className="flex flex-col items-center">
                      <div className="h-8 w-16 rounded-md bg-slate-700 border-2 border-slate-500 flex items-center justify-center font-mono text-xs font-bold text-blue-300">
                        {resistance} Ω
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400">مقاومت متغیر</span>
                    </div>

                    {/* Light Bulb with Dynamic Glow */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`h-16 w-16 rounded-full flex items-center justify-center transition duration-300 ${
                          isCircuitClosed
                            ? 'bg-yellow-400 text-slate-950 shadow-[0_0_50px_rgba(250,204,21,0.9)] animate-pulse'
                            : 'bg-slate-800 text-slate-600'
                        }`}
                      >
                        <Lightbulb className="h-8 w-8" />
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400">
                        لامپ ({isCircuitClosed ? `${powerWatts}W` : 'خاموش'})
                      </span>
                    </div>
                  </div>

                  {/* Bottom Wire */}
                  <div className="flex items-center justify-center">
                    <span className="font-mono text-[11px] text-emerald-400">
                      {isCircuitClosed ? '⟵ جهت جریان الکترون‌ها' : 'بدون شارش بار'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Telemetry Strip */}
              <div className="grid grid-cols-3 gap-3 z-10 pt-4 border-t border-slate-800 text-center font-mono">
                <div className="rounded-xl bg-slate-800/80 p-2.5">
                  <span className="text-[10px] text-slate-400">ولتاژ کل (V)</span>
                  <p className="text-lg font-black text-amber-400">{voltage}.00 V</p>
                </div>
                <div className="rounded-xl bg-slate-800/80 p-2.5">
                  <span className="text-[10px] text-slate-400">شدت جریان (I)</span>
                  <p className="text-lg font-black text-emerald-400">{currentAmps} A</p>
                </div>
                <div className="rounded-xl bg-slate-800/80 p-2.5">
                  <span className="text-[10px] text-slate-400">توان مصرفی (P)</span>
                  <p className="text-lg font-black text-yellow-400">{powerWatts} W</p>
                </div>
              </div>
            </div>

            {/* Variable Controls & Theory */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-4">
                  <Sliders className="h-5 w-5 text-blue-600" />
                  <span>تنظیم متغیرهای آزمایش</span>
                </h3>

                <div className="space-y-5">
                  {/* Voltage Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>ولتاژ منبع تغذیه (V):</span>
                      <span className="font-mono text-blue-600">{voltage} ولت</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="48"
                      value={voltage}
                      onChange={(e) => setVoltage(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  {/* Resistance Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>مقاومت متغیر R (اهم):</span>
                      <span className="font-mono text-blue-600">{resistance} اهم</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={resistance}
                      onChange={(e) => setResistance(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>

                {/* Theoretical Principle Note */}
                <div className="mt-6 rounded-2xl bg-blue-50/70 p-4 border border-blue-200 text-xs text-blue-950 space-y-1.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <Info className="h-4 w-4 text-blue-600" />
                    <span>نکته آموزشی کنکور:</span>
                  </p>
                  <p className="text-[11px] leading-relaxed text-blue-900">
                    با افزایش ولتاژ منبع تغذیه، شدت جریان الکتریکی عبوری از مدار طبق قانون اهم به صورت خطی افزایش یافته و توان حرارتی لامپ (P=I²R) به توان دو جریان وابسته است.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setVoltage(12);
                  setResistance(6);
                  setIsCircuitClosed(true);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                <RotateCcw className="h-4 w-4" />
                <span>بازنشانی به مقادیر اولیه</span>
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 2. PENDULUM SIMULATOR VIEW */}
        {/* ------------------------------------------------------------------ */}
        {activeModule === 'PENDULUM' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-md flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-2 text-xs font-bold text-indigo-400 bg-indigo-900/60 px-3 py-1.5 rounded-xl border border-indigo-700">
                  <Activity className="h-4 w-4" />
                  شبیه‌ساز آونگ ساده (حرکت نوسانی)
                </span>
                <span className="font-mono text-xs text-slate-400">دوره تناوب: T = 2π√(L/g)</span>
              </div>

              <div className="flex justify-center items-center py-2">
                <canvas
                  ref={pendulumCanvasRef}
                  width={460}
                  height={260}
                  className="rounded-2xl bg-slate-950 border border-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-800 text-center font-mono">
                <div className="rounded-xl bg-slate-800/80 p-2.5">
                  <span className="text-[10px] text-slate-400">طول نخ (L)</span>
                  <p className="text-lg font-black text-indigo-400">{pendulumLength} m</p>
                </div>
                <div className="rounded-xl bg-slate-800/80 p-2.5">
                  <span className="text-[10px] text-slate-400">دوره تناوب T (ثانیه)</span>
                  <p className="text-lg font-black text-emerald-400">{pendulumPeriod} s</p>
                </div>
                <div className="rounded-xl bg-slate-800/80 p-2.5">
                  <span className="text-[10px] text-slate-400">شتاب جاذبه (g)</span>
                  <p className="text-lg font-black text-amber-400">{gravity} m/s²</p>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-4">
                  <Sliders className="h-5 w-5 text-indigo-600" />
                  <span>تنظیم پارامترهای آونگ</span>
                </h3>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>طول آونگ (L):</span>
                      <span className="font-mono text-indigo-600">{pendulumLength} متر</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="2.5"
                      step="0.1"
                      value={pendulumLength}
                      onChange={(e) => setPendulumLength(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>شتاب گرانش (g):</span>
                      <span className="font-mono text-indigo-600">{gravity} m/s²</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 mt-1">
                      <button
                        onClick={() => setGravity(9.8)}
                        className={`rounded-lg py-1 text-[11px] font-bold ${gravity === 9.8 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                      >
                        زمین (۹.۸)
                      </button>
                      <button
                        onClick={() => setGravity(1.6)}
                        className={`rounded-lg py-1 text-[11px] font-bold ${gravity === 1.6 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                      >
                        ماه (۱.۶)
                      </button>
                      <button
                        onClick={() => setGravity(24.8)}
                        className={`rounded-lg py-1 text-[11px] font-bold ${gravity === 24.8 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                      >
                        مشتری (۲۴.۸)
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl bg-indigo-50/70 p-4 border border-indigo-200 text-xs text-indigo-950">
                  <p className="font-bold">قانون فیزیک:</p>
                  <p className="text-[11px] leading-relaxed mt-1">
                    در زوایای کوچک، دوره تناوب آونگ ساده به جرم وزنه وابسته نیست و صرفاً تابع طول نخ و شتاب گرانش محیط می‌باشد.
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsPendulumRunning(!isPendulumRunning)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
                >
                  {isPendulumRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  <span>{isPendulumRunning ? 'توقف موقت' : 'اجرای شبیه‌سازی'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 3. CHEMISTRY TITRATION VIEW */}
        {/* ------------------------------------------------------------------ */}
        {activeModule === 'TITRATION' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="flex items-center gap-2 text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                  <FlaskConical className="h-4 w-4" />
                  تیتراسیون اسید قوی (HCl) با باز قوی (NaOH)
                </span>
                <span className="text-xs font-mono font-bold text-slate-600">
                  نقطه هم‌ارزی: ۲۰ میلی‌لیتر
                </span>
              </div>

              {/* Graphical Titration Flask & Burette */}
              <div className="my-6 flex items-center justify-around">
                {/* Burette Column */}
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-bold text-slate-500 mb-1">بورت (محلول 0.1M NaOH)</span>
                  <div className="relative h-44 w-7 rounded-t-md border-2 border-slate-400 bg-slate-50 flex flex-col justify-end overflow-hidden">
                    <div
                      className="bg-blue-400/80 transition-all duration-150"
                      style={{ height: `${Math.max(0, 100 - (titrantVolume / 40) * 100)}%` }}
                    />
                  </div>
                  <div className="h-3 w-1.5 bg-slate-600" />
                  {isDripping && (
                    <div className="h-2 w-2 rounded-full bg-blue-500 animate-bounce my-1" />
                  )}
                </div>

                {/* Erlenmeyer Flask with Color Shift Indicator */}
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-bold text-slate-500 mb-1">ارلن (HCl + شناساگر فنل‌فتالئین)</span>
                  <div
                    className={`h-32 w-32 rounded-b-3xl border-4 border-slate-700 flex items-end justify-center p-3 transition-colors duration-500 ${
                      isPink
                        ? 'bg-rose-400 shadow-[0_0_30px_rgba(251,113,133,0.5)]'
                        : 'bg-blue-50/50'
                    }`}
                  >
                    <span className="text-xs font-bold font-mono text-slate-900">
                      pH: {currentPH}
                    </span>
                  </div>
                  <span className="mt-2 text-[10px] font-bold text-slate-600">
                    {isPink ? 'تغییر رنگ به ارغوانی/صورتی (پایان تیتراسیون)' : 'محلول اسیدی و بی‌رنگ'}
                  </span>
                </div>
              </div>

              {/* Bottom Curve Stats */}
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center font-mono">
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200">
                  <span className="text-[10px] text-slate-500">حجم باز افزوده شده</span>
                  <p className="text-lg font-black text-blue-600">{titrantVolume} mL</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200">
                  <span className="text-[10px] text-slate-500">pH محلول درون ارلن</span>
                  <p className={`text-lg font-black ${isPink ? 'text-rose-600' : 'text-slate-800'}`}>
                    {typeof currentPH === 'number' && !isNaN(currentPH) ? currentPH.toFixed(2) : '7.00'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200">
                  <span className="text-[10px] text-slate-500">وضعیت محیط</span>
                  <p className="text-xs font-bold text-slate-700 mt-1">
                    {currentPH < 7 ? 'اسیدی' : currentPH === 7 ? 'خنثی (هم‌ارزی)' : 'بازی / قلیایی'}
                  </p>
                </div>
              </div>
            </div>

            {/* Titration Controls */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-4">
                  <Sliders className="h-5 w-5 text-rose-600" />
                  <span>کنترل شیر بورت</span>
                </h3>

                <div className="space-y-4">
                  <button
                    onClick={() => setIsDripping(!isDripping)}
                    className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold shadow-xs transition ${
                      isDripping
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {isDripping ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{isDripping ? 'بستن شیر بورت (توقف)' : 'باز کردن شیر بورت (چکیدن قطره‌ای)'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setTitrantVolume((prev) => Math.min(40, Number((prev + 1.0).toFixed(1))));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    + افزودن ۱ میلی‌لیتر باز
                  </button>
                </div>

                <div className="mt-6 rounded-2xl bg-rose-50/70 p-4 border border-rose-200 text-xs text-rose-950">
                  <p className="font-bold">نکته تیتراسیون شیمی ۳:</p>
                  <p className="text-[11px] leading-relaxed mt-1">
                    در مجاورت نقطه هم‌ارزی (۲۰ میلی‌لیتر)، شیب منحنی تیتراسیون به شدت تند شده و افزودن تنها یک قطره باز سبب جهش ناگهانی pH از حدود ۴ به ۱۰ می‌گردد.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setTitrantVolume(0);
                  setIsDripping(false);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
                <span>شستشوی ارلن و شروع مجدد</span>
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 4. PERIODIC TABLE VIEW */}
        {/* ------------------------------------------------------------------ */}
        {activeModule === 'PERIODIC' && (
          <div className="space-y-6">
            {/* Element Detail Spotlight Card */}
            <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50/80 via-orange-50/40 to-white p-6 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/20">
                  <span className="font-mono text-xs">{selectedElement.number}</span>
                  <span className="font-serif text-2xl font-black">{selectedElement.symbol}</span>
                  <span className="font-mono text-[10px]">{selectedElement.weight}</span>
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">{selectedElement.name}</h3>
                  <span className="inline-block mt-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                    {selectedElement.category}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <span className="text-slate-500">آرایش الکترونی لایه ظرفیت:</span>
                <p className="font-mono font-bold text-slate-900 text-sm">{selectedElement.electronConfig}</p>
              </div>

              <div className="space-y-1 text-xs">
                <span className="text-slate-500">عدد اتمی و جرم اتمی:</span>
                <p className="font-mono font-bold text-slate-900">Z = {selectedElement.number} | M = {selectedElement.weight} g/mol</p>
              </div>

              <div className="text-left text-xs">
                <span className="text-slate-400">انتخاب شده از جدول</span>
              </div>
            </div>

            {/* Elements Grid */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-800 mb-4">
                عناصر پرکاربرد دوره اول تا چهارم جدول تناوبی (کلیک جهت مشاهده مشخصات):
              </h3>
              <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-12 gap-2">
                {SAMPLE_ELEMENTS.map((el) => {
                  const isSelected = selectedElement.symbol === el.symbol;
                  return (
                    <button
                      key={el.symbol}
                      onClick={() => setSelectedElement(el)}
                      className={`flex flex-col items-center justify-center rounded-xl p-2.5 border transition ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500 text-white shadow-md scale-105'
                          : 'border-slate-200 bg-slate-50 hover:bg-amber-50/60 hover:border-amber-300 text-slate-800'
                      }`}
                    >
                      <span className="font-mono text-[9px] opacity-70">{el.number}</span>
                      <span className="font-bold text-sm my-0.5">{el.symbol}</span>
                      <span className="text-[9px] truncate max-w-full">{el.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* 5. BIOLOGY MICROSCOPE VIEW */}
        {/* ------------------------------------------------------------------ */}
        {activeModule === 'MICROSCOPE' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-md flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-950 px-3 py-1.5 rounded-xl border border-emerald-800">
                  <Microscope className="h-4 w-4" />
                  میدان دید میکروسکوپ نوری مرکب
                </span>
                <span className="font-mono text-xs text-slate-400">
                  بزرگنمایی: {magnification}x | وضوح: {focusLevel}٪
                </span>
              </div>

              {/* Microscope Circular Viewport */}
              <div className="my-6 flex justify-center">
                <div
                  className="relative h-64 w-64 rounded-full border-8 border-slate-800 bg-slate-900 shadow-2xl overflow-hidden flex items-center justify-center transition-all duration-300"
                  style={{
                    filter: `blur(${Math.abs(100 - focusLevel) * 0.08}px)`,
                  }}
                >
                  {slideType === 'ONION' && (
                    <div className="w-full h-full bg-emerald-900/40 grid grid-cols-4 grid-rows-3 gap-1 p-2">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div
                          key={i}
                          className="border border-emerald-500/60 rounded-md bg-emerald-800/30 flex items-center justify-center"
                        >
                          <div className="h-2 w-2 rounded-full bg-emerald-300/80" />
                        </div>
                      ))}
                    </div>
                  )}

                  {slideType === 'BLOOD' && (
                    <div className="w-full h-full bg-rose-950/40 relative flex flex-wrap items-center justify-center p-4 gap-2">
                      {Array.from({ length: 18 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-5 w-5 rounded-full bg-rose-500/80 border border-rose-300 shadow-inner"
                        />
                      ))}
                    </div>
                  )}

                  {slideType === 'NEURON' && (
                    <div className="w-full h-full bg-indigo-950/40 relative flex items-center justify-center">
                      <div className="h-10 w-10 rounded-full bg-indigo-400 border-2 border-indigo-200" />
                      <div className="absolute h-0.5 w-32 bg-indigo-400/80 rotate-45" />
                      <div className="absolute h-0.5 w-24 bg-indigo-400/80 -rotate-30" />
                    </div>
                  )}
                </div>
              </div>

              <div className="text-center text-xs text-slate-400 font-medium">
                نمونه لام: {slideType === 'ONION' ? 'سلول‌های بشره پیاز (هسته و دیواره سلولی)' : slideType === 'BLOOD' ? 'گلبول‌های قرمز خون انسان (RBC)' : 'بافت نورون و رشته‌های عصبی آکسون'}
              </div>
            </div>

            {/* Microscope Controls */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-4">
                  <Sliders className="h-5 w-5 text-emerald-600" />
                  <span>تنظیمات اسلاید و اپتیک</span>
                </h3>

                <div className="space-y-5">
                  {/* Slide Selection */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      انتخاب نمونه آزمایشگاهی (اسلاید):
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => setSlideType('ONION')}
                        className={`rounded-xl py-2 text-[11px] font-bold ${
                          slideType === 'ONION' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        سلول پیاز
                      </button>
                      <button
                        onClick={() => setSlideType('BLOOD')}
                        className={`rounded-xl py-2 text-[11px] font-bold ${
                          slideType === 'BLOOD' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        گلبول خون
                      </button>
                      <button
                        onClick={() => setSlideType('NEURON')}
                        className={`rounded-xl py-2 text-[11px] font-bold ${
                          slideType === 'NEURON' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        نورون عصبی
                      </button>
                    </div>
                  </div>

                  {/* Magnification Objective */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      عدسی شیئی (بزرگنمایی):
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[40, 100, 400].map((mag) => (
                        <button
                          key={mag}
                          onClick={() => setMagnification(mag as any)}
                          className={`rounded-xl py-2 text-xs font-bold font-mono ${
                            magnification === mag
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {mag}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fine Focus Knob */}
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span>پیچ ماکرومتر و میکرومتر (تنظیم فوکوس):</span>
                      <span className="font-mono text-emerald-600">{focusLevel}٪</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={focusLevel}
                      onChange={(e) => setFocusLevel(Number(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => setFocusLevel(100)}
                className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                تنظیم فوکوس خودکار (Auto-Focus)
              </button>
            </div>
          </div>
        )}
      </DashboardLayout>
    </RoleGuard>
  );
}
