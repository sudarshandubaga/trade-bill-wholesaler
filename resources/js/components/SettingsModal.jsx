import React, { useState, useEffect, useRef } from 'react';
import {
  Settings,
  X,
  Percent,
  Coins,
  Store,
  Phone,
  MapPin,
  DollarSign,
  Save,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  Receipt,
  QrCode,
  Upload,
  Trash2
} from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  tenant,
  onSaveSettings = () => {},
  isSaving = false
}) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    gst_number: '',
    payment_qr_code: '',
    search_priority: 'name',
    currency: '₹',
  });
  const [qrError, setQrError] = useState('');
  const nameInputRef = useRef(null);
  const qrFileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => nameInputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    if (tenant) {
      setFormData({
        name: tenant.name || '',
        phone: tenant.phone || '',
        address: tenant.address || '',
        gst_number: tenant.gst_number || tenant.tax_number || tenant.gstin || '',
        payment_qr_code: tenant.payment_qr_code || '',
        search_priority: tenant.search_priority || 'name',
        currency: tenant.currency || '₹',
      });
      setQrError('');
    }
  }, [tenant, isOpen]);

  if (!isOpen) return null;

  const handleQrFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setQrError('Please select a valid image file (PNG, JPG, WebP, SVG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setQrError('QR image must be smaller than 2 MB.');
      return;
    }
    setQrError('');
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, payment_qr_code: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSaveSettings(formData);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-700 flex items-center justify-center ring-1 ring-amber-500/20">
              <Settings className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg leading-tight">
                Store Settings
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure wholesale billing preferences & business profile
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">

          {/* Business Profile */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-slate-600" />
              <span>Business Profile Information</span>
            </h4>

            <div>
              <label className="text-slate-700 block mb-1 font-bold text-[11px]">
                Garage / Workshop Name <span className="text-rose-500">*</span>
              </label>
              <input
                ref={nameInputRef}
                autoFocus
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-slate-700 block mb-1 font-bold text-[11px]">
                  Contact Phone
                </label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-700 block mb-1 font-bold text-[11px]">
                  Store GSTIN / Tax No
                </label>
                <input
                  type="text"
                  placeholder="e.g. 10AYSPP3209J1ZC"
                  value={formData.gst_number}
                  onChange={(e) => setFormData({ ...formData, gst_number: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-mono uppercase"
                />
              </div>

              <div>
                <label className="text-slate-700 block mb-1 font-bold text-[11px]">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-700 block font-bold text-[11px]">
                  Store Address
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Supports &lt;br /&gt; and &lt;strong&gt;</span>
              </div>
              <textarea
                rows={2}
                placeholder="Shop No., Street, City, State, PIN (Use <br /> for new line)"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white text-xs"
              />
            </div>

            {/* Product Search Priority */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-slate-700 font-bold text-[11px] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Product Search Priority (POS, Inventory &amp; Items)</span>
                </label>
                <span className="text-[10px] text-slate-500">Selected field appears &amp; focuses first</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                    formData.search_priority !== 'short_code'
                      ? 'bg-amber-50 border-amber-400 text-slate-900 ring-1 ring-amber-400/30'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="search_priority"
                    value="name"
                    checked={formData.search_priority !== 'short_code'}
                    onChange={() => setFormData({ ...formData, search_priority: 'name' })}
                    className="accent-amber-500 cursor-pointer"
                  />
                  <div>
                    <div className="font-bold text-xs">Search product by name...</div>
                    <div className="text-[10px] text-slate-500">Product name input shown first</div>
                  </div>
                </label>

                <label
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                    formData.search_priority === 'short_code'
                      ? 'bg-amber-50 border-amber-400 text-slate-900 ring-1 ring-amber-400/30'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="search_priority"
                    value="short_code"
                    checked={formData.search_priority === 'short_code'}
                    onChange={() => setFormData({ ...formData, search_priority: 'short_code' })}
                    className="accent-amber-500 cursor-pointer"
                  />
                  <div>
                    <div className="font-bold text-xs">Search by Exact short code</div>
                    <div className="text-[10px] text-slate-500">Exact short code input shown first</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Payment QR Code Upload */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-slate-700 font-bold text-[11px] flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-amber-600" />
                  <span>Payment QR Code</span>
                </label>
                <span className="text-[10px] text-slate-500">Shown under Mobile No. on printed bills</span>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                {formData.payment_qr_code ? (
                  <div className="w-20 h-20 rounded-xl bg-white border border-slate-200 p-1.5 shrink-0 flex items-center justify-center">
                    <img
                      src={formData.payment_qr_code}
                      alt="Payment QR Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-white border border-dashed border-slate-300 shrink-0 flex flex-col items-center justify-center text-slate-400">
                    <QrCode className="w-6 h-6 mb-1" />
                    <span className="text-[9px] font-semibold">No QR</span>
                  </div>
                )}

                <div className="flex-1 space-y-2">
                  <input
                    ref={qrFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleQrFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => qrFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-amber-400 hover:bg-amber-50 text-slate-800 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-600" />
                      <span>{formData.payment_qr_code ? 'Change QR Image' : 'Upload QR Image'}</span>
                    </button>
                    {formData.payment_qr_code && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, payment_qr_code: '' }));
                          if (qrFileInputRef.current) qrFileInputRef.current.value = '';
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  {qrError ? (
                    <p className="text-[11px] text-rose-600 font-semibold">{qrError}</p>
                  ) : (
                    <p className="text-[10px] text-slate-500">
                      Upload UPI / GPay / PhonePe QR image (PNG, JPG, WebP, max 2 MB).
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving Settings...' : 'Save Settings'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
