import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  ItemCategory,
  ReportType,
  STUDENT_PROFILE,
} from '../types';
import { analyzeItemImage } from '../services/aiService';
import { compressImageFile } from '../utils/imageUtils';

function defaultDateTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

export function ReportForm() {
  const { reportFormPresetType, submitReport, openReportDetail } = useCampusFind();

  const [type, setType] = useState<ReportType>(reportFormPresetType);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [isDragging, setIsDragging] = useState(false);

  // AI Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [colors, setColors] = useState<string[]>([]);
  const [colorInput, setColorInput] = useState('');
  const [brand, setBrand] = useState('');
  const [material, setMaterial] = useState('');
  const [size, setSize] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('Main Library');
  const [dateTime, setDateTime] = useState(defaultDateTimeLocal);
  const [contactInfo, setContactInfo] = useState(
    `${STUDENT_PROFILE.email} · (555) 234-8910`
  );
  const [keptAt, setKeptAt] = useState('');
  const [notes, setNotes] = useState('');

  // Submission State
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setType(reportFormPresetType);
  }, [reportFormPresetType]);

  const runGeminiAnalysis = async (dataUrl: string, mimeType: string) => {
    setIsAnalyzing(true);
    setAiError(null);
    setAiFilled(false);
    try {
      const result = await analyzeItemImage(dataUrl, mimeType);
      setTitle((prev) => prev.trim() || result.suggestedTitle || '');
      if (ITEM_CATEGORIES.includes(result.category)) {
        setCategory(result.category);
      }
      setColors(result.colors ?? []);
      setBrand(result.brand || 'Unknown');
      setMaterial(result.material || '');
      setSize(result.size || '');
      setFeatures(result.distinguishingFeatures ?? []);
      setDescription(result.description || '');
      setAiFilled(true);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'AI image analysis could not run. You can fill in the details manually below.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFile = async (file: File) => {
    setFormError(null);
    setAiError(null);
    try {
      const { dataUrl, mimeType } = await compressImageFile(file);
      setImageUrl(dataUrl);
      setImageMime(mimeType);
      await runGeminiAnalysis(dataUrl, mimeType);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process this image file.'
      );
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const addColorTag = () => {
    const trimmed = colorInput.trim();
    if (!trimmed) return;
    if (!colors.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setColors((prev) => [...prev, trimmed]);
    }
    setColorInput('');
  };

  const removeColorTag = (colorToRemove: string) => {
    setColors((prev) => prev.filter((c) => c !== colorToRemove));
  };

  const addFeatureTag = () => {
    const trimmed = featureInput.trim();
    if (!trimmed) return;
    if (!features.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      setFeatures((prev) => [...prev, trimmed]);
    }
    setFeatureInput('');
  };

  const removeFeatureTag = (featToRemove: string) => {
    setFeatures((prev) => prev.filter((f) => f !== featToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Please provide an item title.');
      return;
    }
    if (!location.trim()) {
      setFormError('Please specify the campus location.');
      return;
    }
    if (!contactInfo.trim()) {
      setFormError('Please include contact info so we can reach you.');
      return;
    }
    if (type === 'found' && !keptAt.trim()) {
      setFormError('Please let us know where the found item is currently kept.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { report } = await submitReport({
        type,
        title: title.trim(),
        category,
        colors,
        brand: brand.trim() || 'Unknown',
        material: material.trim() || 'Not specified',
        size: size.trim() || 'Standard',
        distinguishingFeatures: features,
        description:
          description.trim() ||
          `${type === 'lost' ? 'Lost' : 'Found'} ${title.trim()} near ${location.trim()}.`,
        location: location.trim(),
        dateTime,
        contactInfo: contactInfo.trim(),
        reporterName: STUDENT_PROFILE.name,
        notes: notes.trim(),
        keptAt: type === 'found' ? keptAt.trim() : undefined,
        imageUrl,
      });

      openReportDetail(report.id);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Report a Campus Item
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1.5">
          Upload a clear photo and Gemini will automatically identify category, colors,
          brand, and unique markings to speed up matching.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Lost / Found Segmented Toggle */}
        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setType('lost')}
            className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
              type === 'lost'
                ? 'bg-[#1B365D] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            I lost something
          </button>
          <button
            type="button"
            onClick={() => setType('found')}
            className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
              type === 'found'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            I found something
          </button>
        </div>

        {/* Image Upload & AI Analysis Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                1. Item Photo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Drag and drop an image or browse your device. Photos are compressed automatically.
              </p>
            </div>

            {imageUrl && !isAnalyzing && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => runGeminiAnalysis(imageUrl, imageMime)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#1B365D] hover:bg-slate-50 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Re-analyze photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('');
                    setAiFilled(false);
                    setAiError(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
            className="hidden"
          />

          {!imageUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#1B365D] bg-blue-50/40'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              <Upload className="w-8 h-8 text-[#1B365D] mx-auto mb-3" strokeWidth={1.75} />
              <p className="text-sm font-semibold text-slate-900">
                Drop a photo here, or click to upload
              </p>
              <p className="text-xs text-slate-500 mt-1">
                JPG, PNG, or WebP · Gemini extracts structured details in seconds
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={imageUrl}
                  alt="Uploaded item preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="sm:col-span-7 space-y-3">
                {isAnalyzing && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#1B365D]">
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      Analyzing item photo with Gemini...
                    </div>
                    <p className="text-xs text-slate-600">
                      Identifying category, colors, brand, material, and unique markings to pre-fill your report.
                    </p>
                    <div className="space-y-2 pt-1">
                      <div className="h-2.5 w-3/4 bg-blue-200/70 rounded animate-pulse" />
                      <div className="h-2.5 w-1/2 bg-blue-200/70 rounded animate-pulse" />
                    </div>
                  </div>
                )}

                {!isAnalyzing && aiFilled && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-700 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-emerald-900">
                        Attributes extracted from photo
                      </p>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Review or edit the pre-filled tags and details below before submitting.
                      </p>
                    </div>
                  </div>
                )}

                {!isAnalyzing && aiError && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5">
                    <AlertCircle className="w-4.5 h-4.5 text-amber-700 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-amber-900">
                        Automatic analysis unavailable
                      </p>
                      <p className="text-xs text-amber-800 mt-0.5">{aiError}</p>
                      <p className="text-xs text-amber-800 mt-1">
                        Your photo is still attached — please fill in the item details manually below.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Structured AI-Extracted & Editable Attributes */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              2. Item Details & AI-Extracted Attributes
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Edit any pre-filled field or click the close icon on a tag to adjust before submitting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="report-title"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Item Title *
              </label>
              <input
                id="report-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === 'lost'
                    ? 'e.g., Matte Black Backpack with Space Patch'
                    : 'e.g., Navy Silicone Earbuds Case with Carabiner'
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div>
              <label
                htmlFor="report-category"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Category *
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="report-brand"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Brand
              </label>
              <input
                id="report-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Apple, Hydro Flask, Unknown"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div>
              <label
                htmlFor="report-material"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Material
              </label>
              <input
                id="report-material"
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g., Nylon, Aluminum, Full-grain leather"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div>
              <label
                htmlFor="report-size"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Size / Capacity
              </label>
              <input
                id="report-size"
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="e.g., Medium, Compact, 14-inch, 32 oz"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          </div>

          {/* Editable Colors Chips */}
          <div>
            <label
              htmlFor="color-tag-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Colors (editable tags)
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {colors.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs font-medium text-slate-800"
                >
                  {c}
                  <button
                    type="button"
                    onClick={() => removeColorTag(c)}
                    aria-label={`Remove color ${c}`}
                    className="text-slate-400 hover:text-slate-800"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {colors.length === 0 && (
                <span className="text-xs text-slate-400">
                  No color tags yet — upload a photo or add one below.
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="color-tag-input"
                type="text"
                value={colorInput}
                onChange={(e) => setColorInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addColorTag();
                  }
                }}
                placeholder="Add a color (e.g., Matte Black, Amber)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
              <button
                type="button"
                onClick={addColorTag}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Editable Distinguishing Features Chips */}
          <div>
            <label
              htmlFor="feature-tag-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Distinguishing Features (stickers, scratches, text, engravings)
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {features.map((feat) => (
                <span
                  key={feat}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50/70 border border-blue-200 text-xs font-medium text-[#1B365D]"
                >
                  {feat}
                  <button
                    type="button"
                    onClick={() => removeFeatureTag(feat)}
                    aria-label={`Remove feature ${feat}`}
                    className="text-blue-400 hover:text-[#1B365D]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {features.length === 0 && (
                <span className="text-xs text-slate-400">
                  No distinguishing features added yet.
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="feature-tag-input"
                type="text"
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addFeatureTag();
                  }
                }}
                placeholder="Add unique detail (e.g., Scratched corner, Blue NASA patch)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
              <button
                type="button"
                onClick={addFeatureTag}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="report-description"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Description (1–2 sentences)
            </label>
            <textarea
              id="report-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of the item's appearance and condition."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
            />
          </div>
        </div>

        {/* Location, Timing & Contact */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            3. Location, Timing & Contact
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="report-location"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {type === 'lost' ? 'Where did you lose it? *' : 'Where did you find it? *'}
              </label>
              <input
                id="report-location"
                list="campus-locations-list"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Select or type campus building"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
              <datalist id="campus-locations-list">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="report-datetime"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Date & Time *
              </label>
              <input
                id="report-datetime"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            {type === 'found' && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="report-kept-at"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Where is the item currently kept? *
                </label>
                <input
                  id="report-kept-at"
                  type="text"
                  required
                  value={keptAt}
                  onChange={(e) => setKeptAt(e.target.value)}
                  placeholder="e.g., Science Library Front Desk, Student Union Info Desk, Keeping safely until claimed"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="report-contact"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Contact Information *
              </label>
              <input
                id="report-contact"
                type="text"
                required
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="University email or phone number"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="report-notes"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Optional Notes
              </label>
              <textarea
                id="report-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any extra context (room number, contents to verify ownership, pickup hours)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          </div>
        </div>

        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting || isAnalyzing}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white whitespace-nowrap transition-colors disabled:opacity-60 ${
              type === 'lost'
                ? 'bg-[#1B365D] hover:bg-[#152B4A]'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting & Scanning Matches...
              </>
            ) : (
              <>
                Submit {type === 'lost' ? 'Lost' : 'Found'} Report
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
