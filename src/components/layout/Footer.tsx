import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-xs mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand & Mission */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xl font-black text-white">
              <span>Market</span>
              <span className="text-amber-500">Hub</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              India's multi-vendor marketplace connecting verified vendors and savvy shoppers with real-time stock sync and secure transactions.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>KYC Verified Sellers • 100% Protected</span>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-bold text-white uppercase text-[11px] tracking-wider mb-3">
              Explore Categories
            </h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#" className="hover:text-amber-400 transition">Consumer Electronics</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Home & Kitchen Living</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Fashion & Apparel</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Books & Academic Study</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Sports & Fitness Gear</a></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="font-bold text-white uppercase text-[11px] tracking-wider mb-3">
              Customer Support
            </h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#" className="hover:text-amber-400 transition">Track Your Shipment</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Returns & Refund Policy</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Become a Verified Seller</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Shipping Rates & Speed</a></li>
              <li><a href="#" className="hover:text-amber-400 transition">Terms of Service</a></li>
            </ul>
          </div>

          {/* Trust & Guarantee */}
          <div className="space-y-3">
            <h4 className="font-bold text-white uppercase text-[11px] tracking-wider mb-3">
              Trust & Safety
            </h4>
            <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 text-[11px] space-y-1.5">
              <p className="text-amber-400 font-bold">100% Genuine Products</p>
              <p className="text-slate-400">Directly sourced from verified Indian brands & authorized sellers.</p>
            </div>
            <div className="text-[11px] text-slate-500">
              <p>Secure payments with instant UPI verification & 7-day returns.</p>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-8 mt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-4">
          <p>© 2026 MarketHub Inc. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-slate-300">Privacy Policy</a>
            <a href="#" className="hover:text-slate-300">Security Disclosures</a>
            <a href="#" className="hover:text-slate-300">Sitemap</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
