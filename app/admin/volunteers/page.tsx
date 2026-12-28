"use client";

import { useState, useEffect } from "react";
import { supabase, adminPost } from "@/lib/adminClient";
import { downloadCsv } from "@/lib/csv";
import AdminGate from "../AdminGate";
import { CheckCircle, XCircle, Clock, Download, Search, Filter, ExternalLink, FileText } from "lucide-react";

type Volunteer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  specialty: string;
  availability: string;
  message: string;
  linkedin_url: string;
  cv_url: string;
  medical_profession?: string | null;
  nationality?: string | null;
  years_experience?: number | null;
  humanitarian_experience?: string | null;
  privacy_confirmed_at?: string | null;
  keep_for_future?: boolean;
  status: string;
  notes: string;
  interviewer_name: string;
  interview_link: string;
  created_at: string;
};

export default function AdminVolunteersPage() {
  return (
    <AdminGate>
      <VolunteersDashboard />
    </AdminGate>
  );
}

function VolunteersDashboard() {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSpecialty, setFilterSpecialty] = useState("all");
  const [detailsPopup, setDetailsPopup] = useState<Volunteer | null>(null);
  const [invitePopup, setInvitePopup] = useState<Volunteer | null>(null);
  const [acceptPopup, setAcceptPopup] = useState<Volunteer | null>(null);
  const [rejectPopup, setRejectPopup] = useState<Volunteer | null>(null);
  const [resendPopup, setResendPopup] = useState<Volunteer | null>(null);
  const [interviewerName, setInterviewerName] = useState("");
  const [interviewLink, setInterviewLink] = useState("");
  const [sending, setSending] = useState(false);

  const fetchVolunteers = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("volunteers")
      .select("*")
      .order("created_at", { ascending: false });
    setVolunteers(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchVolunteers(); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  // CVs are private: the server hands out a link that works for a few minutes.
  // The tab opens first, because browsers block one that opens after waiting.
  const openCv = async (volunteerId: string) => {
    const tab = window.open("", "_blank");
    const res = await adminPost("/api/volunteer-cv-link", { volunteerId }).catch(() => null);
    if (!res?.ok) {
      tab?.close();
      alert("❌ Could not open the CV");
      return;
    }
    const { url } = await res.json();
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.href = url;
    }
  };

  const handleInvite = async () => {
    if (!invitePopup || !interviewerName || !interviewLink) return;
    setSending(true);
    await supabase.from("volunteers").update({
      status: "invited",
      interviewer_name: interviewerName,
      interview_link: interviewLink,
    }).eq("id", invitePopup.id);
    await adminPost("/api/send-volunteer-approval", {
        name: invitePopup.name,
        email: invitePopup.email,
        calendlyLink: interviewLink,
        interviewer: interviewerName,
      });
    setSending(false);
    setInvitePopup(null);
    setInterviewerName("");
    setInterviewLink("");
    fetchVolunteers();
  };

  const handleResendInvite = async () => {
    if (!resendPopup) return;
    setSending(true);
    await adminPost("/api/send-volunteer-approval", {
        name: resendPopup.name,
        email: resendPopup.email,
        calendlyLink: resendPopup.interview_link,
        interviewer: resendPopup.interviewer_name,
      });
    setSending(false);
    setResendPopup(null);
    fetchVolunteers();
  };

  const handleAccept = async () => {
    if (!acceptPopup) return;
    setSending(true);
    await supabase.from("volunteers").update({ status: "accepted" }).eq("id", acceptPopup.id);
    await adminPost("/api/send-volunteer-acceptance", {
        name: acceptPopup.name,
        email: acceptPopup.email,
      });
    setSending(false);
    setAcceptPopup(null);
    fetchVolunteers();
  };

  const handleReject = async (sendEmail: boolean) => {
    if (!rejectPopup) return;
    setSending(true);
    await supabase.from("volunteers").update({ status: "rejected" }).eq("id", rejectPopup.id);
    if (sendEmail) {
      await adminPost("/api/send-volunteer-rejection", { name: rejectPopup.name, email: rejectPopup.email });
    }
    setSending(false);
    setRejectPopup(null);
    fetchVolunteers();
  };

  const specialties = [...new Set(volunteers.map(v => v.specialty).filter(Boolean))];

  const filtered = volunteers.filter((v) => {
    const matchSearch = v.name?.toLowerCase().includes(search.toLowerCase()) ||
      v.email?.toLowerCase().includes(search.toLowerCase()) ||
      v.country?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || v.status === filterStatus;
    const matchSpecialty = filterSpecialty === "all" || v.specialty === filterSpecialty;
    return matchSearch && matchStatus && matchSpecialty;
  });

  const stats = {
    total: volunteers.length,
    pending: volunteers.filter(v => v.status === "pending").length,
    invited: volunteers.filter(v => v.status === "invited").length,
    accepted: volunteers.filter(v => v.status === "accepted").length,
    rejected: volunteers.filter(v => v.status === "rejected").length,
  };

  const exportCSV = () => {
    const headers = ["Name", "Email", "Phone", "Country of Residence", "Specialty", "Availability", "Medical Profession", "Nationality", "Years of Experience", "LinkedIn", "Keep for Future", "Status", "Date"];
    const rows = filtered.map(v => [
      v.name, v.email, v.phone || '', v.country, v.specialty,
      v.availability, v.medical_profession, v.nationality, v.years_experience, v.linkedin_url || '', v.keep_for_future ? 'Yes' : 'No', v.status,
      new Date(v.created_at).toLocaleDateString()
    ]);
    downloadCsv("ghar-volunteers.csv", [headers, ...rows]);
  };

  const statusBadge = (status: string) => {
    if (status === "accepted") return <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full"><CheckCircle size={12} />Accepted</span>;
    if (status === "rejected") return <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full"><XCircle size={12} />Rejected</span>;
    if (status === "invited") return <span className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full"><Clock size={12} />Invited</span>;
    return <span className="flex items-center gap-1 text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full"><Clock size={12} />Pending</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-dark">Volunteers Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1">GHAR Organization — Admin Panel</p>
          </div>
          <button onClick={exportCSV}
            className="flex items-center gap-2 bg-primary hover:bg-secondary text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Download size={16} />Export CSV
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total", value: stats.total, color: "text-dark" },
            { label: "Pending", value: stats.pending, color: "text-yellow-500" },
            { label: "Invited", value: stats.invited, color: "text-blue-500" },
            { label: "Accepted", value: stats.accepted, color: "text-green-500" },
            { label: "Rejected", value: stats.rejected, color: "text-red-500" },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-gray-100 p-5">
              <p className="text-gray-400 text-xs mb-1">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4 flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2 flex-1 min-w-48">
            <Search size={16} className="text-gray-400" />
            <input type="text" placeholder="Search by name, email or country..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="text-sm focus:outline-none w-full" />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="invited">Invited</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
            <select value={filterSpecialty} onChange={(e) => setFilterSpecialty(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
              <option value="all">All Specialties</option>
              {specialties.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Details Popup */}
        {detailsPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-lg max-h-[80vh] overflow-y-auto">
              <h3 className="text-lg font-bold text-dark mb-6">👤 {detailsPopup.name}</h3>
              <div className="flex flex-col gap-3 text-sm">
                {[
                  { label: "Email", value: detailsPopup.email },
                  { label: "Phone", value: detailsPopup.phone || '—' },
                  { label: "Country of Residence", value: detailsPopup.country },
                  { label: "Specialty", value: detailsPopup.specialty },
                  { label: "Availability", value: detailsPopup.availability },
                  ...(detailsPopup.medical_profession ? [
                    { label: "Medical profession", value: detailsPopup.medical_profession },
                    { label: "Nationality", value: detailsPopup.nationality },
                    { label: "Years of experience", value: detailsPopup.years_experience },
                  ] : []),
                  { label: "Privacy notice read", value: detailsPopup.privacy_confirmed_at ? new Date(detailsPopup.privacy_confirmed_at).toLocaleDateString() : '—' },
                  { label: "Keep for future (2 years)", value: detailsPopup.keep_for_future ? "Yes" : "No" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-400">{label}</span>
                    <span className="text-dark">{value}</span>
                  </div>
                ))}
                {detailsPopup.linkedin_url && (
                  <div className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-400">LinkedIn</span>
                    <a href={detailsPopup.linkedin_url} target="_blank" rel="noopener noreferrer"
                      className="text-primary hover:underline">View Profile</a>
                  </div>
                )}
                {detailsPopup.cv_url && (
                  <div className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-400">CV</span>
                    <button onClick={() => openCv(detailsPopup.id)}
                      className="text-primary hover:underline">Open CV</button>
                  </div>
                )}
                {detailsPopup.humanitarian_experience && (
                  <div className="flex flex-col gap-1 border-b border-gray-50 pb-2">
                    <span className="text-gray-400">Humanitarian experience</span>
                    <p className="text-dark leading-relaxed bg-gray-50 rounded-lg p-3 mt-1 whitespace-pre-line">
                      {detailsPopup.humanitarian_experience}
                    </p>
                  </div>
                )}
                {detailsPopup.message && (
                  <div className="flex flex-col gap-1 border-b border-gray-50 pb-2">
                    <span className="text-gray-400">Message</span>
                    <p className="text-dark leading-relaxed bg-gray-50 rounded-lg p-3 mt-1">
                      {detailsPopup.message}
                    </p>
                  </div>
                )}
                {detailsPopup.interviewer_name && (
                  <div className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-400">Interviewer</span>
                    <span className="text-dark">{detailsPopup.interviewer_name}</span>
                  </div>
                )}
                {detailsPopup.interview_link && (
                  <div className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-400">Interview Link</span>
                    <a href={detailsPopup.interview_link} target="_blank" rel="noopener noreferrer"
                      className="text-primary hover:underline">Open Link</a>
                  </div>
                )}
                <div className="flex justify-between pb-2">
                  <span className="text-gray-400">Applied</span>
                  <span className="text-dark">{new Date(detailsPopup.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              <button onClick={() => setDetailsPopup(null)}
                className="w-full mt-6 text-gray-400 hover:text-dark text-sm transition-colors border border-gray-200 rounded-lg py-2">
                Close
              </button>
            </div>
          </div>
        )}

        {/* Invite Popup */}
        {invitePopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm">
              <h3 className="text-lg font-bold text-dark mb-2">📅 Invite to Interview</h3>
              <p className="text-gray-400 text-sm mb-6">Send interview invitation to <strong>{invitePopup.name}</strong></p>
              <div className="flex flex-col gap-3 mb-6">
                <input type="text" placeholder="Interviewer name (e.g. Ibrahim Abusaif)"
                  value={interviewerName} onChange={(e) => setInterviewerName(e.target.value)}
                  className="border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors" />
                <input type="url" placeholder="Calendly link"
                  value={interviewLink} onChange={(e) => setInterviewLink(e.target.value)}
                  className="border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors" />
              </div>
              {sending ? (
                <div className="text-center text-gray-400 text-sm py-4">Sending...</div>
              ) : (
                <>
                  <button onClick={handleInvite}
                    disabled={!interviewerName || !interviewLink}
                    className="w-full bg-primary hover:bg-secondary text-white py-2.5 rounded-lg text-sm font-medium transition-colors mb-2 disabled:opacity-50 disabled:cursor-not-allowed">
                    📅 Send Invitation
                  </button>
                  <button onClick={() => { setInvitePopup(null); setInterviewerName(""); setInterviewLink(""); }}
                    className="w-full text-gray-300 hover:text-dark text-xs transition-colors mt-1">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Resend Invite Popup */}
        {resendPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm">
              <h3 className="text-lg font-bold text-dark mb-2">🔄 Resend Invitation</h3>
              <p className="text-gray-400 text-sm mb-2">Resend interview invitation to <strong>{resendPopup.name}</strong></p>
              <p className="text-gray-400 text-sm mb-6">
                Interviewer: <strong>{resendPopup.interviewer_name}</strong>
              </p>
              {sending ? (
                <div className="text-center text-gray-400 text-sm py-4">Sending...</div>
              ) : (
                <>
                  <button onClick={handleResendInvite}
                    className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium transition-colors mb-2">
                    🔄 Resend Invitation Email
                  </button>
                  <button onClick={() => setResendPopup(null)}
                    className="w-full text-gray-300 hover:text-dark text-xs transition-colors mt-1">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Accept Popup */}
        {acceptPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm">
              <h3 className="text-lg font-bold text-dark mb-2">🎉 Accept Volunteer</h3>
              <p className="text-gray-400 text-sm mb-6">
                Send acceptance email to <strong>{acceptPopup.name}</strong>?
              </p>
              {sending ? (
                <div className="text-center text-gray-400 text-sm py-4">Sending...</div>
              ) : (
                <>
                  <button onClick={handleAccept}
                    className="w-full bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-lg text-sm font-medium transition-colors mb-2">
                    🎉 Accept & Send Email
                  </button>
                  <button onClick={() => setAcceptPopup(null)}
                    className="w-full text-gray-300 hover:text-dark text-xs transition-colors mt-1">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Reject Popup */}
        {rejectPopup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm">
              <h3 className="text-lg font-bold text-dark mb-2">❌ Reject Volunteer</h3>
              <p className="text-gray-400 text-sm mb-6">
                Reject <strong>{rejectPopup.name}</strong>?
              </p>
              {sending ? (
                <div className="text-center text-gray-400 text-sm py-4">Sending...</div>
              ) : (
                <>
                  <button onClick={() => handleReject(true)}
                    className="w-full bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-lg text-sm font-medium transition-colors mb-2">
                    ❌ Reject & Send Email
                  </button>
                  <button onClick={() => handleReject(false)}
                    className="w-full border border-gray-200 text-gray-400 hover:text-dark py-2.5 rounded-lg text-sm transition-colors mb-2">
                    Reject without email
                  </button>
                  <button onClick={() => setRejectPopup(null)}
                    className="w-full text-gray-300 hover:text-dark text-xs transition-colors mt-1">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-gray-400">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-gray-400">No volunteers found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Name</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Email</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Country</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Specialty</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Links</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Status</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Date</th>
                    <th className="text-left text-xs text-gray-400 font-medium px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((volunteer) => (
                    <tr key={volunteer.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-dark">{volunteer.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{volunteer.email}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{volunteer.country}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{volunteer.specialty}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          {volunteer.linkedin_url && (
                            <a href={volunteer.linkedin_url} target="_blank" rel="noopener noreferrer"
                              className="text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors">
                              <ExternalLink size={10} />LinkedIn
                            </a>
                          )}
                          {volunteer.cv_url && (
                            <button onClick={() => openCv(volunteer.id)}
                              className="text-xs bg-primary/10 text-primary hover:bg-primary/20 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors">
                              <FileText size={10} />CV
                            </button>
                          )}
                          {!volunteer.linkedin_url && !volunteer.cv_url && <span className="text-xs text-gray-300">—</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">{statusBadge(volunteer.status)}</td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {new Date(volunteer.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          <button onClick={() => setDetailsPopup(volunteer)}
                            className="text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 px-2 py-1.5 rounded-lg transition-colors">
                            👁 View
                          </button>
                          {volunteer.status === "pending" && (
                            <>
                              <button onClick={() => setInvitePopup(volunteer)}
                                className="text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-2 py-1.5 rounded-lg transition-colors">
                                📅 Invite
                              </button>
                              <button onClick={() => setRejectPopup(volunteer)}
                                className="text-xs bg-red-50 text-red-500 hover:bg-red-100 px-2 py-1.5 rounded-lg transition-colors">
                                ❌ Reject
                              </button>
                            </>
                          )}
                          {volunteer.status === "rejected" && (
                            <button onClick={async () => {
                              await supabase.from("volunteers").update({ status: "pending" }).eq("id", volunteer.id);
                              fetchVolunteers();
                            }}
                              className="text-xs bg-yellow-50 text-yellow-600 hover:bg-yellow-100 px-2 py-1.5 rounded-lg transition-colors">
                              🔄 Reconsider
                            </button>
                          )}
                          {volunteer.status === "invited" && (
                            <>
                              <button onClick={() => setAcceptPopup(volunteer)}
                                className="text-xs bg-green-50 text-green-600 hover:bg-green-100 px-2 py-1.5 rounded-lg transition-colors">
                                🎉 Accept
                              </button>
                              <button onClick={() => setRejectPopup(volunteer)}
                                className="text-xs bg-red-50 text-red-500 hover:bg-red-100 px-2 py-1.5 rounded-lg transition-colors">
                                ❌ Reject
                              </button>
                              <button onClick={() => setResendPopup(volunteer)}
                                className="text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 px-2 py-1.5 rounded-lg transition-colors">
                                🔄 Resend
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}