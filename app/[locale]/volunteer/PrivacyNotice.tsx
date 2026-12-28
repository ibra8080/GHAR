"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { volunteerPrivacy } from "@/lib/volunteerPrivacy";

// A text link that opens the volunteer privacy notice in a pop-up, so the filled-in form stays open
export default function PrivacyNotice({ locale, children }: { locale: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const notice = volunteerPrivacy[locale as keyof typeof volunteerPrivacy] ?? volunteerPrivacy.en;
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="text-primary underline font-medium">
        {children}
      </button>
      <dialog ref={dialog} aria-labelledby="privacy-notice-title"
        onClick={(e) => { if (e.target === dialog.current) close(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/50">
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-6">
            <div>
              <h2 id="privacy-notice-title" className="text-xl font-bold text-dark">{notice.title}</h2>
              <p className="mt-1 text-xs text-gray-500">{notice.updated}</p>
            </div>
            <button type="button" onClick={close} aria-label={notice.close} className="p-1 text-gray-500 hover:text-dark">
              <X size={22} />
            </button>
          </div>
          <div className="flex flex-col gap-5 overflow-y-auto p-6 text-sm leading-relaxed text-gray-600">
            {notice.sections.map(({ heading, text, items }) => (
              <section key={heading}>
                <h3 className="mb-1 font-bold text-dark">{heading}</h3>
                {text && <p className="break-words">{text}</p>}
                {items && <ul className="list-disc space-y-1 ps-5">{items.map((item) => <li key={item}>{item}</li>)}</ul>}
              </section>
            ))}
            <a href={`/${locale}/privacy`} target="_blank" rel="noopener" className="w-fit text-primary underline">
              {notice.policyLink}
            </a>
          </div>
          <div className="border-t border-gray-100 p-4 text-center">
            <button type="button" onClick={close} className="rounded-lg bg-primary px-8 py-2.5 text-sm font-semibold text-white">
              {notice.close}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
