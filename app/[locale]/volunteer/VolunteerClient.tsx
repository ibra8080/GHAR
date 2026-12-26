"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Globe, Users, MapPin } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { CV_BUCKET, CV_MAX_BYTES } from "@/lib/volunteerCv";
import { useTranslations, useLocale } from "next-intl";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const specialties = [
  "Medical / Healthcare", "Education / Teaching", "Engineering / Technical",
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

// Uploads the CV to private storage and returns its file name
async function uploadCv(file: File): Promise<string> {
  const res = await fetch("/api/volunteer-cv", { method: "POST" });
  if (!res.ok) throw new Error("No upload permission");
  const { path, token } = await res.json();
  // Some phones report no file type for a PDF, so it is set here
  const pdf = new Blob([file], { type: "application/pdf" });
  const { error } = await supabase.storage.from(CV_BUCKET).uploadToSignedUrl(path, token, pdf);
  if (error) throw error;
  return path;
}

const cvErrors = {
  file: {
    en: "Please choose a PDF file of at most 10 MB.",
    ar: "يرجى اختيار ملف PDF بحجم لا يتجاوز 10 ميجابايت.",
    de: "Bitte wählen Sie eine PDF-Datei mit höchstens 10 MB.",
  },
  upload: {
    en: "The CV could not be uploaded. Please try again, or remove the file and send the application without it.",
    ar: "تعذر رفع السيرة الذاتية. يرجى المحاولة مرة أخرى، أو إزالة الملف وإرسال الطلب بدونه.",
    de: "Der Lebenslauf konnte nicht hochgeladen werden. Bitte versuchen Sie es erneut oder entfernen Sie die Datei und senden Sie die Bewerbung ohne sie.",
  },
};

export default function VolunteerClient({ jobs }: { jobs: Job[] }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", country: "", specialty: "", availability: "", message: "", linkedin_url: "" });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvError, setCvError] = useState<keyof typeof cvErrors | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [emailError, setEmailError] = useState("");
  const t = useTranslations("volunteer");
  const locale = useLocale();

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
    const isPdf = (await file.slice(0, 1024).text()).includes("%PDF-");
    if (!isPdf || file.size > CV_MAX_BYTES) {
      input.value = "";
      setCvError("file");
      return;
    }
    setCvFile(file);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.country || !form.specialty || !form.availability) return;
    setStatus("loading");

    let cv_path = "";
    if (cvFile) {
      try {
        cv_path = await uploadCv(cvFile);
      } catch {
        setCvError("upload");
        setStatus("idle");
        return;
      }
    }

    const res = await fetch("/api/volunteers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, cv_path }),
    }).catch(() => null);

    if (!res?.ok) { setStatus("error"); return; }

    setStatus("success");
    setForm({ name: "", phone: "", email: "", country: "", specialty: "", availability: "", message: "", linkedin_url: "" });
    setCvFile(null);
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
      <section className="py-16 bg-primary/5">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-dark mb-2 text-center">{t("formTitle")}</h2>
          <p className="text-gray-500 text-center mb-10">{t("formSubtitle")}</p>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input type="text" placeholder={t("namePlaceholder")} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="border border-gray-200 rounded-lg px-4 py-3 text-sm text-dark focus:outline-none focus:border-primary transition-colors" />
                <input type="tel" placeholder={t("phonePlaceholder")} value={form.phone}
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
                <label className="text-sm text-gray-500 block mb-2">
                  {locale === "ar" ? "السيرة الذاتية PDF (اختياري)" : locale === "de" ? "Lebenslauf PDF (optional)" : "CV / Resume PDF (optional)"}
                </label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleCvChange(e.target)}
                  className="text-sm text-gray-600 w-full"
                />
                {cvFile && <p className="text-xs text-secondary mt-1">✅ {cvFile.name}</p>}
                {cvError && <p className="text-xs text-red-500 mt-1">{cvErrors[cvError][locale as "en" | "ar" | "de"] ?? cvErrors[cvError].en}</p>}
              </div>
              {status === "success" && <p className="text-secondary text-sm text-center">{t("successMessage")}</p>}
              {status === "error" && <p className="text-red-500 text-sm text-center">{t("errorMessage")}</p>}
              <button onClick={handleSubmit}
                disabled={status === "loading" || !form.name || !form.email || !form.country || !form.specialty || !form.availability || !!emailError}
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
                <p className="text-gray-500 text-sm leading-relaxed mb-4">{getDesc(job)}</p>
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