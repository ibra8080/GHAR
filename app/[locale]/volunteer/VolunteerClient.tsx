"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Heart, Globe, Users, MapPin } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { CV_BUCKET, CV_MAX_BYTES, CV_TYPES, type CvType } from "@/lib/volunteerCv";
import { MEDICAL_SPECIALTY } from "@/lib/volunteerForm";
import PrivacyNotice from "./PrivacyNotice";
import { useTranslations, useLocale } from "next-intl";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const specialties = [
  MEDICAL_SPECIALTY, "Education / Teaching", "Engineering / Technical",
  "Legal / Compliance", "Finance / Accounting", "Marketing / Communications",
  "Logistics / Operations", "Social Work / Counseling", "Translation / Languages",
  "IT / Software Development", "Other",
];

const availabilities = [
  "Full-time (on-site)", "Part-time (on-site)", "Remote only", "Weekends only", "Flexible",
];

type Job = {
  id: string;
  title: string;
  titleAr: string;
  titleDe: string;
  desc: string;
  descAr: string;
  descDe: string;
  type: string;
  location: string;
};

const typeColors: Record<string, string> = {
  'full-time': 'bg-primary/10 text-primary',
  'part-time': 'bg-accent/10 text-accent',
  'volunteer': 'bg-secondary/10 text-secondary',
};

const typeLabels: Record<string, Record<string, string>> = {
  'full-time': { en: 'Full-time', ar: 'دوام كامل', de: 'Vollzeit' },
  'part-time': { en: 'Part-time', ar: 'دوام جزئي', de: 'Teilzeit' },
  'volunteer': { en: 'Volunteer', ar: 'تطوع', de: 'Freiwillig' },
};

// Recognises a file by its first bytes, because phones do not always report a file type
async function detectCvType(file: File): Promise<CvType | null> {
  const start = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const startsWith = (...bytes: number[]) => bytes.every((byte, i) => start[i] === byte);
  if (new TextDecoder("latin1").decode(start).includes("%PDF-")) return "pdf";
  if (startsWith(0x50, 0x4b, 0x03, 0x04) && /\.docx$/i.test(file.name)) return "docx";
  if (startsWith(0xd0, 0xcf, 0x11, 0xe0) && /\.doc$/i.test(file.name)) return "doc";
  return null;
}

// Uploads the CV to private storage and returns its file name
async function uploadCv(file: File): Promise<string> {
  const type = await detectCvType(file);
  const res = await fetch("/api/volunteer-cv", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type }),
  });
  if (!type || !res.ok) throw new Error("No upload permission");
  const { path, token } = await res.json();
  const { error } = await supabase.storage
    .from(CV_BUCKET)
    .uploadToSignedUrl(path, token, new Blob([file], { type: CV_TYPES[type] }));
  if (error) throw error;
  return path;
}

const emptyForm = {
  name: "", phone: "", email: "", country: "", specialty: "", availability: "", message: "", linkedin_url: "",
  medical_profession: "", nationality: "", years_experience: "", humanitarian_experience: "",
  privacy_confirmed: false, keep_for_future: false,
};

const inputClass = "border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors";

export default function VolunteerClient({ jobs }: { jobs: Job[] }) {
  const [form, setForm] = useState(emptyForm);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvError, setCvError] = useState<"cvFileError" | "cvUploadError" | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [emailError, setEmailError] = useState("");
  const cvInput = useRef<HTMLInputElement>(null);
  const t = useTranslations("volunteer");
  const locale = useLocale();

  const isMedical = form.specialty === MEDICAL_SPECIALTY;
  const isComplete = Boolean(
    form.name && form.email && !emailError && form.country && form.specialty && form.availability && cvFile && form.privacy_confirmed &&
    (!isMedical || (form.phone && form.medical_profession && form.nationality && form.years_experience))
  );

  // The medical volunteer ad links here with ?specialty=medical
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("specialty") === "medical") {
      setForm((current) => ({ ...current, specialty: MEDICAL_SPECIALTY })); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, []);

  const reasons = [
    { icon: <Heart size={28} className="text-primary" />, title: t("reason1Title"), desc: t("reason1Desc") },
    { icon: <Globe size={28} className="text-primary" />, title: t("reason2Title"), desc: t("reason2Desc") },
    { icon: <Users size={28} className="text-primary" />, title: t("reason3Title"), desc: t("reason3Desc") },
  ];

  const handleCvChange = async (input: HTMLInputElement) => {
    const file = input.files?.[0] || null;
    setCvError(null);
    setCvFile(null);
    if (!file) return;
    if (file.size > CV_MAX_BYTES || !(await detectCvType(file))) {
      input.value = "";
      setCvError("cvFileError");
      return;
    }
    setCvFile(file);
  };

  const handleSubmit = async () => {
    if (!isComplete || !cvFile) return;
    setStatus("loading");

    let cv_path: string;
    try {
      cv_path = await uploadCv(cvFile);
    } catch {
      setCvError("cvUploadError");
      setStatus("idle");
      return;
    }

    const res = await fetch("/api/volunteers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, cv_path }),
    }).catch(() => null);

    if (!res?.ok) { setStatus("error"); return; }

    setStatus("success");
    setForm(emptyForm);
    setCvFile(null);
    if (cvInput.current) cvInput.current.value = "";
  };

  const getTitle = (job: Job) => locale === "ar" ? job.titleAr : locale === "de" ? job.titleDe : job.title;
  const getDesc = (job: Job) => locale === "ar" ? job.descAr : locale === "de" ? job.descDe : job.desc;

  return (
    <>
      {/* Why Volunteer */}
      <section className="py-16 px-4 max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-dark mb-10 text-center">{t("whyTitle")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reasons.map((reason, i) => (
            <div key={i} className="flex flex-col items-center text-center p-6 rounded-xl border border-gray-100 bg-white shadow-sm">
              <div className="mb-4">{reason.icon}</div>
              <h3 className="text-dark font-bold text-lg mb-2">{reason.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{reason.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Volunteer Form */}
      <section id="apply" className="py-16 bg-primary/5 scroll-mt-20">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-dark mb-2 text-center">{t("formTitle")}</h2>
          <p className="text-gray-500 text-center mb-10">{t("formSubtitle")}</p>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input type="text" placeholder={t("namePlaceholder")} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors" />
                <input type="tel" placeholder={isMedical ? `${t("phonePlaceholder")} *` : t("phonePlaceholder")} value={form.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9+\s\-()]/g, "");
                    setForm({ ...form, phone: val });
                  }}
                  className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors" />
              </div>
              <div className="flex flex-col gap-1">
                <input type="email" placeholder={t("emailPlaceholder")} value={form.email}
                  onChange={(e) => {
                    const val = e.target.value.toLowerCase();
                    setForm({ ...form, email: val });
                    setEmailError(val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? "Please enter a valid email address" : "");
                  }}
                  onBlur={() => {
                    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
                      setEmailError("Please enter a valid email address");
                    }
                  }}
                  className={`border rounded-lg px-4 py-3 text-sm text-dark focus:outline-none transition-colors ${emailError ? "border-red-400 focus:border-red-400" : "border-gray-200 focus:border-primary"}`} />
                {emailError && <p className="text-red-500 text-xs">{emailError}</p>}
              </div>
              <input type="text" placeholder={t("countryPlaceholder")} value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors" />
              <select value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors">
                <option value="">{t("specialtyPlaceholder")}</option>
                {specialties.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {isMedical && (
                <>
                  <input type="text" placeholder={t("medicalProfession")} value={form.medical_profession}
                    onChange={(e) => setForm({ ...form, medical_profession: e.target.value })} className={inputClass} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input type="text" placeholder={t("nationality")} value={form.nationality}
                      onChange={(e) => setForm({ ...form, nationality: e.target.value })} className={inputClass} />
                    <input type="text" inputMode="numeric" placeholder={t("yearsExperience")} value={form.years_experience}
                      onChange={(e) => setForm({ ...form, years_experience: e.target.value.replace(/\D/g, "").slice(0, 2) })} className={inputClass} />
                  </div>
                  <textarea rows={3} placeholder={t("humanitarianExperience")} value={form.humanitarian_experience}
                    onChange={(e) => setForm({ ...form, humanitarian_experience: e.target.value })} className={`${inputClass} resize-none`} />
                </>
              )}
              <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}
                className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors">
                <option value="">{t("availabilityPlaceholder")}</option>
                {availabilities.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <textarea placeholder={t("messagePlaceholder")} rows={4} value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors resize-none" />
              <input
                type="url"
                placeholder={locale === "ar" ? "رابط LinkedIn أو Xing (اختياري)" : locale === "de" ? "LinkedIn oder Xing Profil (optional)" : "LinkedIn or Xing Profile URL (optional)"}
                value={form.linkedin_url}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors"
              />
              <div className="border border-gray-200 rounded-lg px-4 py-3">
                <label htmlFor="cv" className="text-sm text-gray-500 block mb-2">{t("cvLabel")}</label>
                <input
                  id="cv"
                  ref={cvInput}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => handleCvChange(e.target)}
                  className="text-sm text-gray-600 w-full"
                />
                {cvFile && <p className="text-xs text-secondary mt-1">✅ {cvFile.name}</p>}
                <p className="text-xs text-gray-400 mt-2">{t("cvHint")}</p>
                {cvError && <p className="text-xs text-red-500 mt-1">{t(cvError)}</p>}
              </div>
              <div className="flex flex-col gap-3 text-sm text-gray-600">
                <div className="flex items-start gap-3">
                  <input id="privacy" type="checkbox" checked={form.privacy_confirmed}
                    onChange={(e) => setForm({ ...form, privacy_confirmed: e.target.checked })}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary" />
                  <div>
                    {t.rich("privacyConfirm", {
                      label: (chunks) => <label htmlFor="privacy">{chunks}</label>,
                      notice: (chunks) => <PrivacyNotice locale={locale}>{chunks}</PrivacyNotice>,
                    })}
                  </div>
                </div>
                <label className="flex items-start gap-3">
                  <input type="checkbox" checked={form.keep_for_future}
                    onChange={(e) => setForm({ ...form, keep_for_future: e.target.checked })}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary" />
                  <span>{t("keepForFuture")}</span>
                </label>
              </div>
              {status === "success" && <p className="text-secondary text-sm text-center">{t("successMessage")}</p>}
              {status === "error" && <p className="text-red-500 text-sm text-center">{t("errorMessage")}</p>}
              <button onClick={handleSubmit}
                disabled={status === "loading" || !isComplete}
                className="bg-primary hover:bg-secondary text-white py-3 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {status === "loading" ? t("submitting") : t("submitApplication")}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Open Positions */}
      {jobs.length > 0 && (
        <section className="py-16 px-4 max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-dark mb-10 text-center">{t("openPositions")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <div key={job.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-dark font-bold text-lg">{getTitle(job)}</h3>
                  <span className={`text-xs px-3 py-1 rounded-full font-medium ${typeColors[job.type] || 'bg-gray-100 text-gray-500'}`}>
                    {typeLabels[job.type]?.[locale] || job.type}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-gray-400 text-xs mb-3">
                  <MapPin size={12} />
                  <span>{job.location}</span>
                </div>
                <p className="text-gray-500 text-sm leading-relaxed mb-4 line-clamp-4">{getDesc(job)}</p>
                <Link href={`/${locale}/jobs/${job.id}`} className="text-primary text-sm font-medium hover:underline">
                  {t("applyNow")} →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-16 bg-primary text-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-4">{t("ctaTitle")}</h2>
          <p className="text-white/80 mb-8 text-lg">{t("ctaSubtitle")}</p>
          <Link href={`/${locale}/donate`} className="bg-secondary hover:bg-green-700 text-white px-12 py-3 rounded font-semibold text-lg transition-colors">
            {t("donateNow")}
          </Link>
        </div>
      </section>
    </>
  );
}