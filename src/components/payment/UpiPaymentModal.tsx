import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import type { PaymentSuccessDetails } from './UpiQrPayment';

type VerificationStage = 'awaiting' | 'scanning' | 'verifying' | 'completed';

interface UpiPaymentModalProps {
  isOpen: boolean;
  amount: number;
  orderId?: string;
  payerVpa?: string;
  onClose: () => void;
  onPaymentSuccess: (details: PaymentSuccessDetails) => void;
}

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', tag: 'GPay' },
  { id: 'phonepe', name: 'PhonePe', tag: 'PhonePe' },
  { id: 'paytm', name: 'Paytm UPI', tag: 'Paytm' },
  { id: 'bhim', name: 'BHIM NPCI', tag: 'BHIM' },
];

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  isOpen,
  amount,
  orderId,
  payerVpa,
  onClose,
  onPaymentSuccess,
}) => {
  const { showToast } = useToast();

  const [qrNonce, setQrNonce] = useState<number>(1);
  const [timerSeconds, setTimerSeconds] = useState<number>(300);
  const [stage, setStage] = useState<VerificationStage>('awaiting');
  const [selectedApp, setSelectedApp] = useState<string>('UPI QR Scanner');
  const [copiedVpa, setCopiedVpa] = useState<boolean>(false);
  const [utrId, setUtrId] = useState<string>('');
  const [verifiedAt, setVerifiedAt] = useState<string>('');

  const timersRef = useRef<number[]>([]);

  const stableOrderRef = useMemo(
    () => orderId || `ORD-${Math.floor(100000 + (amount % 899999))}`,
    [orderId, amount]
  );

  const merchantVpa = 'markethub@okhdfcbank';

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isOpen) {
      clearScheduledTimers();
      return;
    }
    setStage('awaiting');
    setTimerSeconds(300);
    setUtrId('');
    setVerifiedAt('');

    const countdown = window.setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 300));
    }, 1000);

    return () => {
      window.clearInterval(countdown);
      clearScheduledTimers();
    };
  }, [isOpen]);

  // Deterministic 25x25 mock QR code matrix
  const qrModules = useMemo(() => {
    const size = 25;
    const matrix: boolean[][] = Array.from({ length: size }, () =>
      Array(size).fill(false)
    );

    const drawFinder = (row: number, col: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (
            r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          ) {
            matrix[row + r][col + c] = true;
          }
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (r === 0 || r === 4 || c === 0 || c === 4 || (r === 2 && c === 2)) {
          matrix[16 + r][16 + c] = true;
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      if (i % 2 === 0) {
        matrix[6][i] = true;
        matrix[i][6] = true;
      }
    }
    matrix[size - 8][8] = true;

    let hash = 0;
    const seed = `${stableOrderRef}-${amount}-${qrNonce}-${payerVpa || ''}`;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) ||
          (r < 8 && c >= size - 8) ||
          (r >= size - 8 && c < 8);
        const inAlignment = r >= 16 && r <= 20 && c >= 16 && c <= 20;
        const inCenterLogo = r >= 10 && r <= 14 && c >= 10 && c <= 14;
        if (inFinder || inAlignment || inCenterLogo) continue;

        const pseudo = Math.sin((r * 17 + c * 23 + hash) * 0.13) * 10000;
        matrix[r][c] = Math.abs(pseudo) % 1 > 0.45;
      }
    }

    return matrix;
  }, [stableOrderRef, amount, qrNonce, payerVpa]);

  if (!isOpen) return null;

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleCopyVpa = () => {
    try {
      navigator.clipboard.writeText(merchantVpa);
      setCopiedVpa(true);
      showToast('UPI ID copied to clipboard', 'success');
      window.setTimeout(() => setCopiedVpa(false), 1800);
    } catch {
      showToast(`Merchant UPI ID: ${merchantVpa}`, 'info');
    }
  };

  const handleRegenerateQr = () => {
    if (stage === 'scanning' || stage === 'verifying') return;
    setQrNonce((n) => n + 1);
    setTimerSeconds(300);
    setStage('awaiting');
    showToast('Fresh UPI QR code generated', 'info');
  };

  const handleSimulatePayment = (appLabel = 'UPI QR Scanner') => {
    if (stage !== 'awaiting') return;
    clearScheduledTimers();
    setSelectedApp(appLabel);
    setStage('scanning');

    const t1 = window.setTimeout(() => {
      setStage('verifying');
    }, 650);

    const t2 = window.setTimeout(() => {
      const generatedUtr = `UPI${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;
      const nowStr = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setUtrId(generatedUtr);
      setVerifiedAt(nowStr);
      setStage('completed');

      try {
        confetti({
          particleCount: 95,
          spread: 70,
          origin: { y: 0.55 },
          colors: ['#10b981', '#059669', '#f59e0b', '#3b82f6'],
        });
      } catch {}

      showToast(
        `Instant Verification complete! ₹${amount.toLocaleString('en-IN')} paid (${generatedUtr})`,
        'success',
        'UPI Payment Completed'
      );

      const t3 = window.setTimeout(() => {
        onPaymentSuccess({
          upiTxnId: generatedUtr,
          paymentMode: 'UPI_MODAL_QR',
          appUsed: appLabel,
          timestamp: nowStr,
        });
      }, 1200);
      timersRef.current.push(t3);
    }, 1550);

    timersRef.current.push(t1, t2);
  };

  const statusConfig = {
    awaiting: {
      badge: 'Awaiting Scan',
      headline: 'Instant Verification Ready',
      detail: 'Scan the mock QR code with any UPI app or click Simulate Payment below.',
      boxClass:
        'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200',
      dotClass: 'bg-amber-500 animate-pulse',
    },
    scanning: {
      badge: 'QR Detected',
      headline: 'Instant Verification: Reading QR...',
      detail: `Authorizing ₹${amount.toLocaleString('en-IN')} via ${selectedApp}`,
      boxClass:
        'bg-blue-50/90 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200',
      dotClass: 'bg-blue-500 animate-ping',
    },
    verifying: {
      badge: 'Verifying UTR',
      headline: 'Instant Verification in Progress...',
      detail: 'Confirming NPCI FastPath settlement with beneficiary bank...',
      boxClass:
        'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200',
      dotClass: 'bg-indigo-500 animate-ping',
    },
    completed: {
      badge: 'Verified & Paid',
      headline: 'Instant Verification: Payment Completed',
      detail: `UTR ${utrId} settled at ${verifiedAt}`,
      boxClass:
        'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200',
      dotClass: 'bg-emerald-500',
    },
  }[stage];

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-payment-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-xs text-slate-800 dark:text-slate-100">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
              UPI
            </div>
            <div>
              <h3
                id="upi-payment-modal-title"
                className="text-sm font-black text-slate-900 dark:text-white leading-tight"
              >
                UPI Payment
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Scan Mock QR • NPCI Instant Settlement
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-mono font-bold text-[11px]">
              <Clock className="w-3 h-3" />
              {formatTimer(timerSeconds)}
            </span>
            <button
              type="button"
              onClick={onClose}
              disabled={stage === 'scanning' || stage === 'verifying'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-40"
              aria-label="Close UPI Payment modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Amount & Merchant VPA Banner */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                Payable Amount
              </span>
              <span className="text-xl font-black text-slate-900 dark:text-white">
                ₹{amount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                Merchant VPA
              </span>
              <button
                type="button"
                onClick={handleCopyVpa}
                className="inline-flex items-center gap-1 font-mono font-bold text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <span>{merchantVpa}</span>
                {copiedVpa ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {/* Mock QR Code Frame */}
          <div className="flex flex-col items-center">
            <div className="relative w-48 h-48 bg-white p-3.5 rounded-2xl border-2 border-slate-900 dark:border-emerald-500/80 shadow-md flex items-center justify-center overflow-hidden">
              <svg
                viewBox="0 0 25 25"
                className={`w-full h-full text-slate-950 transition-opacity ${
                  stage === 'completed' ? 'opacity-20' : 'opacity-100'
                }`}
                fill="currentColor"
                aria-label="Mock UPI QR Code"
              >
                {qrModules.map((row, r) =>
                  row.map((active, c) =>
                    active ? (
                      <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} />
                    ) : null
                  )
                )}
              </svg>

              {/* Center Rupee Emblem or Verified Tick */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {stage === 'completed' ? (
                  <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg">
                    <Check className="w-9 h-9 stroke-[3]" />
                  </div>
                ) : (
                  <div className="w-9 h-9 bg-white border-2 border-slate-900 rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-emerald-700 font-black text-sm">₹</span>
                  </div>
                )}
              </div>

              {/* Animated Scan Line while active */}
              {stage !== 'completed' && (
                <div
                  className={`absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_10px_#10b981] pointer-events-none ${
                    stage === 'scanning' || stage === 'verifying'
                      ? 'animate-bounce top-1/2'
                      : 'animate-pulse top-1/2'
                  }`}
                />
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-medium">
                <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Ref: {stableOrderRef}
              </span>
              <button
                type="button"
                onClick={handleRegenerateQr}
                disabled={stage === 'scanning' || stage === 'verifying'}
                className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className="w-3 h-3" />
                Regenerate QR
              </button>
            </div>
          </div>

          {/* Instant Verification Status Indicator */}
          <div
            data-testid="instant-verification-indicator"
            className={`p-3.5 rounded-xl border transition-all space-y-2 ${statusConfig.boxClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusConfig.dotClass}`} />
                <span className="font-black text-xs flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {statusConfig.headline}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/60 font-mono font-bold text-[10px] border border-current/20">
                {statusConfig.badge}
              </span>
            </div>

            <p className="text-[11px] opacity-90 leading-snug">{statusConfig.detail}</p>

            {/* Verification Progress Stepper */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-bold">
              <div
                className={`py-1 px-2 rounded-md text-center border ${
                  stage !== 'awaiting'
                    ? 'bg-white/90 dark:bg-slate-900/80 border-current/30'
                    : 'opacity-60 border-current/15'
                }`}
              >
                1. QR Scan
              </div>
              <div
                className={`py-1 px-2 rounded-md text-center border ${
                  stage === 'verifying' || stage === 'completed'
                    ? 'bg-white/90 dark:bg-slate-900/80 border-current/30'
                    : 'opacity-60 border-current/15'
                }`}
              >
                2. Instant Verify
              </div>
              <div
                className={`py-1 px-2 rounded-md text-center border ${
                  stage === 'completed'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'opacity-60 border-current/15'
                }`}
              >
                3. Completed
              </div>
            </div>
          </div>

          {/* Quick App Simulators */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Smartphone className="w-3 h-3" />
              Pay directly via UPI App
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {UPI_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  disabled={stage !== 'awaiting'}
                  onClick={() => handleSimulatePayment(app.name)}
                  className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-emerald-500 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 font-bold text-[11px] text-slate-700 dark:text-slate-200 transition cursor-pointer disabled:opacity-45"
                >
                  {app.tag}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="pt-1 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={stage === 'scanning' || stage === 'verifying'}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSimulatePayment('Mock UPI QR Scan')}
              disabled={stage !== 'awaiting'}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              {stage === 'awaiting' && (
                <>
                  <QrCode className="w-4 h-4" />
                  <span>Simulate QR Scan &amp; Instant Verify</span>
                </>
              )}
              {(stage === 'scanning' || stage === 'verifying') && (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Running Instant Verification...</span>
                </>
              )}
              {stage === 'completed' && (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Payment Completed! Redirecting...</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Protected by 256-bit NPCI UPI 2.0 Instant Verification</span>
          </div>
        </div>
      </div>
    </div>
  );
};
