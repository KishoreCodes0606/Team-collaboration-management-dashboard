import React, { useRef, useState } from 'react';
import { Layers, ShieldCheck, Star, Award, Camera, Loader2 } from 'lucide-react';
import ImageCropModal from './ImageCropModal';
import { fileToPreviewDataUrl } from '../utils/imageUtils';

export default function ProfileView({ currentUser, userTasks, onUpdatePhoto }) {
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [cropImage, setCropImage] = useState(null); // pending data URL for the crop modal
  const fileRef = useRef(null);
  const completedTasks = userTasks.filter(t => t.status === "Completed");

  // Spark-safe avatar upload: pick → crop (1:1 square) → ~256px base64 data URL
  // written to the member doc (no Firebase Storage needed on Spark).
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-picking the same file
    if (!file) return;
    setPhotoError('');
    try {
      const preview = await fileToPreviewDataUrl(file);
      setCropImage(preview);
    } catch (err) {
      setPhotoError(err?.message || 'Could not read the photo.');
    }
  };

  const handleCropConfirm = async (croppedDataUrl) => {
    setCropImage(null);
    setSavingPhoto(true);
    try {
      await onUpdatePhoto(croppedDataUrl);
    } catch (err) {
      setPhotoError(err?.message || 'Could not update photo.');
    } finally {
      setSavingPhoto(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Square-crop modal — opened after picking an image, before saving */}
      <ImageCropModal
        isOpen={!!cropImage}
        imageDataUrl={cropImage}
        onClose={() => setCropImage(null)}
        onConfirm={handleCropConfirm}
      />

      {/* Profile Header Banner */}
      <div className="glass-panel p-8 rounded-3xl border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-cyan-500/10 via-purple-500/5 to-transparent pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-6">
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-2xl overflow-hidden ring-4 ring-cyan-500/40 shadow-2xl bg-slate-950">
                <img
                  src={currentUser.photo}
                  alt={currentUser.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <label
                title="Change profile photo"
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center cursor-pointer shadow-lg border-2 border-slate-900 transition-all hover:scale-110"
              >
                {savingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileRef}
                  onChange={handlePhotoChange}
                  disabled={savingPhoto}
                />
              </label>
            </div>

            {photoError && <p className="text-[11px] text-rose-400 mt-1">{photoError}</p>}

            <div className="space-y-1">
              <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>TN NEXORA — {currentUser.role}</span>
              </div>
              <h1 className="text-3xl font-extrabold text-white">{currentUser.name}</h1>
              <div className="text-sm font-medium text-slate-300 flex items-center space-x-2">
                <span>{currentUser.role}</span>
                <span className="text-slate-600">•</span>
                <span className="text-cyan-400">{currentUser.team}</span>
              </div>
              <div className="text-xs text-slate-400 font-mono pt-1">{currentUser.email}</div>
              {photoError && <div className="text-[11px] text-rose-400 mt-1">{photoError}</div>}
              <div className="text-[10px] text-slate-500 mt-1">Click the camera on your avatar to change it — you'll crop it to a 1:1 square, resized to 256px before saving.</div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl min-w-[220px] text-center space-y-1">
            <div className="text-xs text-slate-400 font-medium">Performance Score</div>
            <div className="text-3xl font-black text-amber-400 flex items-center justify-center space-x-1">
              <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
              <span>{currentUser.rating}</span>
              <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
            </div>
            <div className="text-[10px] text-emerald-400 font-semibold">Top Tier Leadership</div>
          </div>
        </div>
      </div>

      {/* Badges & Module Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Badges Showcase */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <h2 className="text-base font-bold text-slate-100 mb-4 flex items-center space-x-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span>Achievement Badges & Recognition</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentUser.badges && currentUser.badges.map((badge, idx) => (
              <div key={idx} className="bg-slate-900/80 border border-amber-500/20 p-3.5 rounded-2xl flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 text-lg">
                  🏆
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-100">{badge}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">TN NEXORA Leadership Badge</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assigned Module Details */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <h2 className="text-base font-bold text-slate-100 mb-4 flex items-center space-x-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>Role & Scope Overview</span>
          </h2>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold">Scope</span>
              <div className="font-bold text-sm text-cyan-300 mt-0.5">{currentUser.assignedModule}</div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 text-[10px]">Access Level:</span>
                <div className="font-semibold text-slate-200 uppercase">{currentUser.workspaceAccess}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Total Completed:</span>
                <div className="font-semibold text-emerald-400 font-mono">{completedTasks.length} Tasks</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
