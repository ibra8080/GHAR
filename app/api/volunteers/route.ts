import { Resend } from "resend";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { escapeHtml } from "@/lib/escapeHtml";
import { isEmail, text } from "@/lib/formInput";
import { isNewCvPath } from "@/lib/volunteerCv";
import { MEDICAL_SPECIALTY } from "@/lib/volunteerForm";
import { VOLUNTEER_PRIVACY_VERSION } from "@/lib/volunteerPrivacy";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendConfirmation(name: string, email: string) {
  try {
    await resend.emails.send({
      from: "GHAR Organization <info@ghar-ngo.com>",
      to: email,
      replyTo: "info@ghar-ngo.com",
      subject: "Your Volunteer Application has been Received",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1A6FA0; padding: 24px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">GHAR Organization</h1>
          </div>
          <div style="padding: 32px; background: #ffffff;">
            <h2 style="color: #2A2A2A;">Dear ${escapeHtml(name)},</h2>
            <p style="color: #555; line-height: 1.6;">
              Thank you for applying to volunteer with GHAR Organization. We have received your application and are truly grateful for your interest in supporting our humanitarian mission.
            </p>
            <div style="background: #f0f9ff; border-left: 4px solid #1A6FA0; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
              <p style="color: #1A6FA0; font-weight: bold; margin: 0 0 8px 0;">What happens next?</p>
              <p style="color: #555; margin: 0; line-height: 1.6;">
                Our team will review your application and get back to you within <strong>3–5 business days</strong>. If your profile matches our current volunteer needs, we will contact you to arrange a brief interview.
              </p>
            </div>
            <p style="color: #555; line-height: 1.6;">
              In the meantime, you can learn more about our work and projects on our website:
            </p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="https://www.ghar-ngo.com/en/projects"
                style="background: #2D8F16; color: white; padding: 14px 32px;
                border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">
                View Our Projects
              </a>
            </div>
            <p style="color: #555; line-height: 1.6;">
              If you have any questions, please don't hesitate to contact us at
              <a href="mailto:info@ghar-ngo.com" style="color: #1A6FA0;">info@ghar-ngo.com</a>.
            </p>
            <p style="color: #555; margin-bottom: 0;">
              With gratitude,<br/>
              <strong>The GHAR Organization Team</strong>
            </p>
          </div>
          <div style="background: #f5f5f5; padding: 16px; text-align: center;">
            <p style="color: #888; font-size: 12px; margin: 0;">
              German Humanitarian Relief Organization e.V. | Kulenkampffallee 193, 28213 Bremen, Germany
            </p>
            <p style="color: #aaa; font-size: 11px; margin: 8px 0 0 0;">
              Your personal data will be processed in accordance with GHAR's Privacy Policy and applicable data protection regulations.
            </p>
          </div>
        </div>
      `,
    });
  } catch (error) {
    // The application is already saved, so a failed email must not fail the request.
    console.error("Volunteer confirmation email error:", error);
  }
}

// Public volunteer form: saves the application, then confirms it by email.
export async function POST(request: Request) {
  try {
    const input = await request.json();
    const cvPath = text(input.cv_path, 100);
    const linkedin = text(input.linkedin_url, 500);
    const isMedical = text(input.specialty, 100) === MEDICAL_SPECIALTY;
    const years = Math.round(Number(input.years_experience));
    const row = {
      name: text(input.name, 200),
      phone: text(input.phone, 50),
      email: text(input.email, 254),
      country: text(input.country, 100),
      specialty: text(input.specialty, 100),
      availability: text(input.availability, 100),
      message: text(input.message, 5000),
      // Links are opened from the admin panel, so accept only the expected kinds.
      linkedin_url: /^[a-z][a-z0-9+.-]*:/i.test(linkedin) && !/^https?:\/\//i.test(linkedin) ? "" : linkedin,
      cv_url: isNewCvPath(cvPath) ? cvPath : "",
      status: "pending",
      privacy_confirmed_at: new Date().toISOString(),
      privacy_version: VOLUNTEER_PRIVACY_VERSION,
      keep_for_future: input.keep_for_future === true,
      ...(isMedical && {
        medical_profession: text(input.medical_profession, 200),
        nationality: text(input.nationality, 100),
        years_experience: input.years_experience !== "" && years >= 0 && years <= 70 ? years : null,
        humanitarian_experience: text(input.humanitarian_experience, 3000),
      }),
    };
    // The CV is required for everyone, the extra answers only for medical volunteers.
    const medicalComplete =
      !isMedical || (row.phone && row.medical_profession && row.nationality && row.years_experience !== null);
    if (!row.name || !isEmail(row.email) || !row.country || !row.specialty || !row.availability || !row.cv_url || !medicalComplete || input.privacy_confirmed !== true) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // One confirmation per address and day, so the form cannot be used to flood someone's inbox.
    const { count } = await supabase
      .from("volunteers")
      .select("id", { count: "exact", head: true })
      .eq("email", row.email)
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    const { error } = await supabase.from("volunteers").insert([row]);
    if (error) throw error;

    if (!count) await sendConfirmation(row.name, row.email);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Save volunteer error:", error);
    return NextResponse.json({ error: "Failed to save application" }, { status: 500 });
  }
}
