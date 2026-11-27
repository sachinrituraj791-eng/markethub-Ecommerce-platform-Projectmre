import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useToast } from '../../context/ToastContext';
import {
  QrCode,
  Copy,
  Check,
  Clock,
  ShieldCheck,
  Smartphone,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Maximize2,
  X,
  Lock,
  Camera,
  Zap,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronRight,
  Info
} from 'lucide-react';

export interface PaymentSuccessDetails {
  upiTxnId: string;
  paymentMode: string;
  appUsed?: string;
  timestamp: string;
}

interface UpiQrPaymentProps {
  amount: number;
  orderId?: string;
  onPaymentSuccess: (details: PaymentSuccessDetails) => void;
  onCancel?: () => void;
  isModal?: boolean;
}

interface UpiApp {
  id: string;
  name: string;
  tagline: string;
  logoBg: string;
  logoColor: string;
  badge?: string;
}

const POPULAR_UPI_APPS: UpiApp[] = [
  {
    id: 'gpay',
    name: 'Google Pay',
    tagline: 'Instant Bank Pay',
    logoBg: 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    logoColor: 'text-blue-600',
    badge: 'Popular',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    tagline: 'UPI 2.0 Auto-detect',
    logoBg: 'bg-purple-600',
    logoColor: 'text-white',
    badge: 'Fastest',
  },
  {
    id: 'paytm',
    name: 'Paytm UPI',
    tagline: 'Wallet & Bank Transfer',
    logoBg: 'bg-sky-500',
    logoColor: 'text-white',
  },
  {
    id: 'bhim',
    name: 'BHIM UPI',
    tagline: 'NPCI Official Gateway',
    logoBg: 'bg-emerald-700',
    logoColor: 'text-white',
    badge: 'Govt NPCI',
  },
  {
    id: 'cred',
    name: 'CRED Pay',
    tagline: 'Members Reward Pay',
    logoBg: 'bg-slate-950 dark:bg-black',
    logoColor: 'text-amber-400',
    badge: 'Rewards',
  },
  {
    id: 'amazon',
    name: 'Amazon Pay',
    tagline: 'Cashback & Balance',
    logoBg: 'bg-amber-500',
    logoColor: 'text-slate-950',
  },
];

export const UpiQrPayment: React.FC<UpiQrPaymentProps> = ({
  amount,
  orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
  onPaymentSuccess,
  onCancel,
}) => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'qr' | 'scanner' | 'apps'>('qr');
  const [copied, setCopied] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(300); // 5 minutes
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedApp, setSelectedApp] = useState<UpiApp | null>(null);
  const [verifiedDetails, setVerifiedDetails] = useState<PaymentSuccessDetails | null>(null);

  // Scanner Simulator States
  const [scannerActive, setScannerActive] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [targetLocked, setTargetLocked] = useState<boolean>(false);
  const scanTimerRef = useRef<any>(null);

  const merchantVpa = 'markethub@okhdfcbank';
  const merchantName = 'MarketHub India Pvt Ltd';

  // Standard UPI Deep-Link URI format recognized by all Indian UPI apps
  const upiDeepLink = useMemo(() => {
    const params = new URLSearchParams({
      pa: merchantVpa,
      pn: merchantName,
      am: String(amount),
      cu: 'INR',
      tn: `Order ${orderId}`,
    });
    return `upi://pay?${params.toString()}`;
  }, [amount, orderId]);

  // Expiry countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 300));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleCopyVpa = () => {
    try {
      navigator.clipboard.writeText(merchantVpa);
      setCopied(true);
      showToast('UPI VPA copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Beneficiary VPA: markethub@okhdfcbank', 'info');
    }
  };

  // Trigger payment verification animation
  const triggerPaymentSuccess = (appName = 'UPI Dynamic QR') => {
    setIsVerifying(true);

    const generatedTxnId = `UPI${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;
    const details: PaymentSuccessDetails = {
      upiTxnId: generatedTxnId,
      paymentMode: 'UPI_DYNAMIC_QR',
      appUsed: appName,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };

    setTimeout(() => {
      setIsVerifying(false);
      setIsVerified(true);
      setVerifiedDetails(details);

      try {
        confetti({
          particleCount: 110,
          spread: 75,
          origin: { y: 0.55 },
          colors: ['#10b981', '#059669', '#34d399', '#f59e0b', '#3b82f6'],
        });
      } catch {}

      showToast(`Payment of ₹${amount.toLocaleString('en-IN')} Verified! UTR: ${generatedTxnId}`, 'success', 'Payment Received');

      // Auto-progress callback after showing success animation
      setTimeout(() => {
        onPaymentSuccess(details);
      }, 1600);
    }, 1300);
  };

  // Mock Scanner Controller
  const startMockScan = () => {
    setScannerActive(true);
    setScanProgress(0);
    setTargetLocked(false);

    let progress = 0;
    if (scanTimerRef.current) clearInterval(scanTimerRef.current);

    scanTimerRef.current = setInterval(() => {
      progress += 12;
      setScanProgress(Math.min(progress, 100));

      if (progress >= 50 && !targetLocked) {
        setTargetLocked(true);
      }

      if (progress >= 100) {
        clearInterval(scanTimerRef.current);
        setScannerActive(false);
        triggerPaymentSuccess('Phone Camera Scanner');
      }
    }, 200);
  };

  const handleSimulateAppPayment = (app: UpiApp) => {
    setSelectedApp(app);
    triggerPaymentSuccess(app.name);
  };

  // 25x25 QR Matrix generation
  const qrModules = useMemo(() => {
    const size = 25;
    const matrix: boolean[][] = Array(size).fill(false).map(() => Array(size).fill(false));

    const drawFinder = (row: number, col: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (
            r === 0 || r === 6 || c === 0 || c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          ) {
            matrix[row + r][col + c] = true;
          }
        }
      }
    };

    drawFinder(0, 0); // Top-left
    drawFinder(0, size - 7); // Top-right
    drawFinder(size - 7, 0); // Bottom-left

    // Alignment Pattern
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2)) {
          matrix[16 + r][16 + c] = true;
        }
      }
    }

    // Timing bars
    for (let i = 8; i < size - 8; i++) {
      if (i % 2 === 0) {
        matrix[6][i] = true;
        matrix[i][6] = true;
      }
    }

    matrix[size - 8][8] = true;

    // Fill data areas
    let hash = 0;
    const seed = `${orderId}-${amount}`;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        const inAlignment = r >= 16 && r <= 20 && c >= 16 && c <= 20;
        const inCenterLogo = r >= 10 && r <= 14 && c >= 10 && c <= 14;

        if (inTopLeft || inTopRight || inBottomLeft || inAlignment || inCenterLogo) {
          continue;
        }

        const pseudo = Math.sin((r * 13 + c * 19 + hash) * 0.1) * 10000;
        matrix[r][c] = (Math.abs(pseudo) % 1) > 0.46;
      }
    }

    return matrix;
  }, [amount, orderId]);

  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs text-slate-800 dark:text-slate-100 transition-all relative overflow-hidden">
      
      {/* SUCCESS OVERLAY ANIMATION STATE */}
      {isVerified && verifiedDetails && (
        <div className="absolute inset-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          {/* Animated Glow Rings */}
          <div className="relative mb-4 flex items-center justify-center">
            <div className="absolute w-24 h-24 rounded-full bg-emerald-500/20 animate-ping" />
            <div className="absolute w-20 h-20 rounded-full bg-emerald-500/30 animate-pulse" />
            <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg relative z-10 scale-100 transition-transform">
              <Check className="w-9 h-9 stroke-[3]" />
            </div>
          </div>

          <div className="space-y-1 max-w-sm">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-extrabold text-[11px] border border-emerald-200 dark:border-emerald-800">
              <Sparkles className="w-3.5 h-3.5" />
              NPCI FastPath Verified
            </span>
            <h3 className="text-xl font-black text-slate-900 dark:text-white pt-1">
              Payment Verified!
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Amount of <strong className="text-emerald-600 dark:text-emerald-400">₹{amount.toLocaleString('en-IN')}</strong> successfully credited
            </p>
          </div>

          {/* Receipt details */}
          <div className="mt-4 p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-left text-xs w-full max-w-xs space-y-2 font-mono">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[10px] uppercase font-bold">UPI Ref / UTR</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px]">{verifiedDetails.upiTxnId}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[10px] uppercase font-bold">Paid Through</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 text-[11px]">{verifiedDetails.appUsed}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[10px] uppercase font-bold">Beneficiary</span>
              <span className="text-slate-700 dark:text-slate-300 text-[11px]">markethub@okhdfcbank</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[10px] uppercase font-bold">Time</span>
              <span className="text-slate-500 text-[11px]">{verifiedDetails.timestamp}</span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 font-medium">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
            <span>Advancing to confirmation...</span>
          </div>
        </div>
      )}

      {/* TOP HEADER */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
            UPI
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
              Instant UPI Gateway
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Zero surcharge • Official NPCI 2.0 Settlement
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            data-testid="inline-instant-verification-status"
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
              isVerified
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : isVerifying
                ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                : 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isVerified
                  ? 'bg-emerald-500'
                  : isVerifying
                  ? 'bg-indigo-500 animate-ping'
                  : 'bg-emerald-500 animate-pulse'
              }`}
            />
            <span>
              {isVerified
                ? 'Instant Verification: Completed'
                : isVerifying
                ? 'Instant Verification: Checking...'
                : 'Instant Verification Ready'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 rounded-lg text-[11px] font-bold border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            <span className="font-mono">{formatTimer(timerSeconds)}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Expand Fullscreen QR"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* SUB-TABS: QR CODE | MOCK SCANNER | POPULAR APPS */}
      <div className="flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl mb-4 text-xs font-bold gap-1">
        <button
          type="button"
          onClick={() => {
            setActiveTab('qr');
            setScannerActive(false);
          }}
          className={`flex-1 py-1.5 px-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 text-[11px] ${
            activeTab === 'qr'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <QrCode className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Dynamic QR</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('scanner');
            startMockScan();
          }}
          className={`flex-1 py-1.5 px-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 text-[11px] ${
            activeTab === 'scanner'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Camera className="w-3.5 h-3.5 text-amber-500" />
          <span>Mock Scanner</span>
          <span className="px-1.5 py-0.2 bg-amber-500 text-slate-950 font-black rounded-full text-[9px]">
            Live
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('apps');
            setScannerActive(false);
          }}
          className={`flex-1 py-1.5 px-2 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 text-[11px] ${
            activeTab === 'apps'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-blue-500" />
          <span>Payment Apps</span>
          <span className="text-[10px] text-slate-400">({POPULAR_UPI_APPS.length})</span>
        </button>
      </div>

      {/* TAB 1: DYNAMIC QR CODE DISPLAY */}
      {activeTab === 'qr' && (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Dynamic Vector QR Standee */}
          <div className="relative group shrink-0">
            <div className="w-44 h-44 bg-white p-3 rounded-2xl border-2 border-slate-900 dark:border-amber-500/80 shadow-md flex items-center justify-center relative overflow-hidden">
              <svg
                viewBox="0 0 25 25"
                className="w-full h-full text-slate-950 shape-rendering-crispEdges"
                fill="currentColor"
              >
                {qrModules.map((row, r) =>
                  row.map((active, c) => {
                    if (!active) return null;
                    return (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                      />
                    );
                  })
                )}
              </svg>

              {/* Center Rupee Badge */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-8 h-8 bg-white border-2 border-slate-900 rounded-full flex items-center justify-center shadow-md">
                  <span className="text-emerald-700 font-black text-xs">₹</span>
                </div>
              </div>

              {/* Laser beam animation */}
              <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_8px_#10b981] animate-pulse top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
            </div>

            <div className="mt-2 text-center">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Pay: ₹{amount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Right Info & Actions */}
          <div className="flex-1 space-y-3 text-xs text-left w-full">
            {/* Merchant VPA & Copy Button */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">
                  Beneficiary UPI ID (VPA)
                </span>
                <button
                  type="button"
                  onClick={handleCopyVpa}
                  className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied!' : 'Copy ID'}</span>
                </button>
              </div>
              <p className="font-mono font-bold text-slate-900 dark:text-white text-xs select-all">
                {merchantVpa}
              </p>
            </div>

            {/* Quick action buttons */}
            <div className="space-y-2 pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('scanner');
                    startMockScan();
                  }}
                  className="flex-1 py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer border border-slate-200 dark:border-slate-700"
                >
                  <Camera className="w-3.5 h-3.5 text-amber-500" />
                  <span>Open Mock Scanner</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('apps')}
                  className="flex-1 py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer border border-slate-200 dark:border-slate-700"
                >
                  <Smartphone className="w-3.5 h-3.5 text-blue-500" />
                  <span>Choose App</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => triggerPaymentSuccess('UPI Dynamic QR')}
                disabled={isVerifying || isVerified}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying with HDFC Bank Gateway...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Simulate Successful QR Payment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MOCK QR SCANNER (CAMERA SIMULATOR) */}
      {activeTab === 'scanner' && (
        <div className="space-y-3">
          <div className="relative mx-auto w-full max-w-sm h-64 bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-800 shadow-xl flex flex-col justify-between p-3">
            {/* Viewfinder Top Bar */}
            <div className="flex items-center justify-between text-white z-20">
              <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/10">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                CAMERA VIEWFINDER SIMULATOR
              </span>

              <button
                type="button"
                onClick={() => setTorchOn(!torchOn)}
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  torchOn ? 'bg-amber-400 text-slate-950' : 'bg-white/20 text-white hover:bg-white/30'
                }`}
                title="Toggle Flashlight"
              >
                <Zap className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Simulated camera background feed */}
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
              {/* Dim simulated background image with QR code in view */}
              <div className={`w-36 h-36 bg-white p-2 rounded-xl transition-all duration-300 ${
                targetLocked ? 'scale-105 shadow-[0_0_25px_#10b981]' : 'scale-95 opacity-80'
              }`}>
                <svg viewBox="0 0 25 25" className="w-full h-full text-slate-950" fill="currentColor">
                  {qrModules.map((row, r) =>
                    row.map((active, c) => (active ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} /> : null))
                  )}
                </svg>
              </div>

              {/* Torch Light Flare */}
              {torchOn && (
                <div className="absolute inset-0 bg-amber-100/15 pointer-events-none" />
              )}
            </div>

            {/* Reticle / Viewfinder Corner Brackets */}
            <div className="absolute inset-6 pointer-events-none flex items-center justify-center">
              <div className={`w-44 h-44 border-2 rounded-2xl relative transition-colors ${
                targetLocked ? 'border-emerald-400' : 'border-amber-400/80'
              }`}>
                {/* 4 Corner Markers */}
                <span className="absolute -top-1 -left-1 w-4 h-4 border-t-3 border-l-3 border-emerald-400" />
                <span className="absolute -top-1 -right-1 w-4 h-4 border-t-3 border-r-3 border-emerald-400" />
                <span className="absolute -bottom-1 -left-1 w-4 h-4 border-b-3 border-l-3 border-emerald-400" />
                <span className="absolute -bottom-1 -right-1 w-4 h-4 border-b-3 border-r-3 border-emerald-400" />

                {/* Moving Scanning Laser Beam */}
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34d399] animate-bounce top-1/3" />
              </div>
            </div>

            {/* Viewfinder Bottom Status */}
            <div className="z-20 bg-slate-900/85 backdrop-blur-md rounded-xl p-2 border border-white/10 text-center space-y-1">
              <div className="flex items-center justify-between text-[11px] text-white">
                <span className="font-bold">
                  {targetLocked ? 'Target Locked: MarketHub UPI' : 'Align camera over QR code...'}
                </span>
                <span className="font-mono text-emerald-400 font-bold">{scanProgress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-all duration-200"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={startMockScan}
              className="flex-1 py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Rescan QR</span>
            </button>
            <button
              type="button"
              onClick={() => triggerPaymentSuccess('Camera Scan Direct')}
              className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Instant Authorize</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: POPULAR PAYMENT APPS LIST */}
      {activeTab === 'apps' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Select your installed UPI Application:
            </span>
            <span className="text-[10px] text-slate-400">One-click simulated approval</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {POPULAR_UPI_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => handleSimulateAppPayment(app)}
                disabled={isVerifying}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 text-left transition flex items-center justify-between cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-xs shadow-2xs border ${app.logoBg} ${app.logoColor}`}
                  >
                    {app.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        {app.name}
                      </span>
                      {app.badge && (
                        <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">
                          {app.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {app.tagline}
                    </p>
                  </div>
                </div>

                <div className="flex items-center text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>

          {/* Deep link fallback button for mobile devices */}
          <div className="pt-1">
            <a
              href={upiDeepLink}
              className="w-full py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Launch native UPI Intent on this device</span>
            </a>
          </div>
        </div>
      )}

      {/* FULLSCREEN QR EXPAND MODAL */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full bg-slate-100 dark:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Scan with Mobile UPI Camera
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Point your PhonePe, Google Pay, or Paytm camera at the QR code below
            </p>

            <div className="w-64 h-64 mx-auto bg-white p-4 rounded-2xl border-4 border-slate-900 relative shadow-lg flex items-center justify-center">
              <svg viewBox="0 0 25 25" className="w-full h-full text-slate-950" fill="currentColor">
                {qrModules.map((row, r) =>
                  row.map((active, c) => (active ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} /> : null))
                )}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-12 h-12 bg-white border-2 border-slate-900 rounded-full flex items-center justify-center shadow-lg">
                  <span className="text-emerald-700 font-black text-lg">₹</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">Total Payable</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                ₹{amount.toLocaleString('en-IN')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false);
                triggerPaymentSuccess('Fullscreen QR Scan');
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simulate Successful Scan & Pay</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
