// The volunteer privacy notice shown in the form. The version is stored with every application,
// so change it whenever the text changes.
export const VOLUNTEER_PRIVACY_VERSION = "2026-12-28.2";

type Section = { heading: string; text?: string; items?: string[] };
type Notice = { title: string; updated: string; sections: Section[]; policyLink: string; close: string };

const address = "Kulenkampffallee 193, 28213 Bremen";
const authority = "Georgstraße 122-124, 27570 Bremerhaven, office@datenschutz.bremen.de";

export const volunteerPrivacy: Record<"en" | "de" | "ar", Notice> = {
  en: {
    title: "Volunteer Privacy Notice",
    updated: "Last updated: 28 December 2026",
    policyLink: "General Privacy Policy",
    close: "Close",
    sections: [
      {
        heading: "1. Who we are",
        text: `The German Humanitarian Relief Organization e.V. (GHAR e.V.), ${address}, Germany, represented by its board, is responsible for processing the personal data of people who apply to volunteer with us. Contact for all privacy questions: info@ghar-ngo.com.`,
      },
      {
        heading: "2. What information we collect",
        items: [
          "Name, e-mail address, phone number and country of residence",
          "Area of expertise, availability and your message",
          "Your CV and, if you provide it, a link to your LinkedIn or Xing profile",
          "For medical volunteers also: profession and medical specialty, nationality, years of professional experience and previous humanitarian experience",
        ],
      },
      {
        heading: "3. What you should not send",
        text: "Please do not send passport copies, certificates or other sensitive documents at this stage, and leave information about health, religion or political opinions out of your CV. We only ask for further documents when a specific role or project requires them.",
      },
      {
        heading: "4. Why we use your information",
        items: [
          "To review your application and contact you about it",
          "To find suitable volunteers for our activities and humanitarian projects",
          "To organise and coordinate volunteer work",
          "Nationality: to assess entry, visa and security requirements for possible assignments abroad",
        ],
      },
      {
        heading: "5. Legal basis",
        text: "We process your application because you asked us to consider you as a volunteer (Art. 6(1)(b) GDPR) and because of our legitimate interest in organising our volunteer work and defending ourselves against legal claims (Art. 6(1)(f) GDPR). We keep your data for future opportunities only with your consent (Art. 6(1)(a) GDPR).",
      },
      {
        heading: "6. Who receives your data",
        text: "Within GHAR, only the people who coordinate volunteers have access. Service providers process data on our behalf: Supabase (database and CV storage in Frankfurt, Germany), Vercel (website hosting), Resend (sending e-mails) and our e-mail provider. We do not routinely share applications with other organisations. If a specific project requires sharing your data with a partner organisation, we inform you beforehand about the recipient and the purpose.",
      },
      {
        heading: "7. Transfers outside the EU",
        text: "Some of our service providers are based in the USA, so data may also be processed there. Such transfers take place only under the conditions of Art. 44 ff. GDPR, for example on the basis of the EU-U.S. Data Privacy Framework or the EU standard contractual clauses. You can ask us for more information about these safeguards.",
      },
      {
        heading: "8. How long we keep your data",
        items: [
          "If we cannot offer you a role: until 6 months after our decision",
          "If you agreed to be considered for future opportunities: up to 2 years, or until you withdraw your consent",
          "If you volunteer with us: for the duration of your work and afterwards only as long as the law requires or legal claims are possible",
          "If you withdraw your application: we delete your data without undue delay, unless the law requires us to keep it",
        ],
      },
      {
        heading: "9. Your rights",
        text: "You have the right to access, correct and delete your data, to restrict its processing and to receive it in a portable format. You can object at any time, on grounds relating to your particular situation, to processing based on our legitimate interests. You can withdraw your consent at any time with effect for the future. An e-mail to info@ghar-ngo.com is enough.",
      },
      {
        heading: "10. Right to complain",
        text: `You can complain to a data protection authority, for example the one responsible for us: Der Landesbeauftragte für Datenschutz und Informationsfreiheit der Freien Hansestadt Bremen, ${authority}.`,
      },
      {
        heading: "11. Do you have to provide this data?",
        text: "No law obliges you to. Without the fields marked with *, however, we cannot process your application. Consent to being kept for future opportunities is voluntary and does not affect your application. We do not use automated decision-making or profiling.",
      },
    ],
  },
  de: {
    title: "Datenschutzhinweise für Freiwillige",
    updated: "Stand: 28. Dezember 2026",
    policyLink: "Allgemeine Datenschutzerklärung",
    close: "Schließen",
    sections: [
      {
        heading: "1. Verantwortlicher",
        text: `Verantwortlich für die Verarbeitung der personenbezogenen Daten von Personen, die sich bei uns ehrenamtlich engagieren möchten, ist die German Humanitarian Relief Organization e.V. (GHAR e.V.), ${address}, vertreten durch den Vorstand. Kontakt für alle Fragen zum Datenschutz: info@ghar-ngo.com.`,
      },
      {
        heading: "2. Welche Daten wir erheben",
        items: [
          "Name, E-Mail-Adresse, Telefonnummer und Wohnsitzland",
          "Fachgebiet, Verfügbarkeit und Ihre Nachricht",
          "Ihren Lebenslauf und, falls angegeben, den Link zu Ihrem LinkedIn- oder Xing-Profil",
          "Bei medizinischen Freiwilligen zusätzlich: Beruf und medizinische Fachrichtung, Staatsangehörigkeit, Berufserfahrung in Jahren und bisherige humanitäre Erfahrung",
        ],
      },
      {
        heading: "3. Was Sie uns nicht senden sollten",
        text: "Bitte senden Sie in dieser Phase keine Passkopien, Zeugnisse oder andere sensible Dokumente und lassen Sie Angaben zu Gesundheit, Religion oder politischen Meinungen im Lebenslauf weg. Weitere Unterlagen fordern wir nur an, wenn eine bestimmte Aufgabe oder ein Projekt sie erfordert.",
      },
      {
        heading: "4. Wofür wir Ihre Daten verwenden",
        items: [
          "Prüfung Ihrer Bewerbung und Kontaktaufnahme mit Ihnen",
          "Suche nach geeigneten Freiwilligen für unsere Aktivitäten und humanitären Projekte",
          "Organisation und Koordination der ehrenamtlichen Arbeit",
          "Staatsangehörigkeit: Prüfung von Einreise-, Visa- und Sicherheitsanforderungen bei möglichen Einsätzen im Ausland",
        ],
      },
      {
        heading: "5. Rechtsgrundlagen",
        text: "Wir verarbeiten Ihre Bewerbung, weil Sie uns um die Prüfung eines ehrenamtlichen Engagements gebeten haben (Art. 6 Abs. 1 lit. b DSGVO), sowie aufgrund unseres berechtigten Interesses an der Organisation unserer ehrenamtlichen Arbeit und an der Abwehr von Rechtsansprüchen (Art. 6 Abs. 1 lit. f DSGVO). Für künftige Einsatzmöglichkeiten speichern wir Ihre Daten nur mit Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).",
      },
      {
        heading: "6. Wer Ihre Daten erhält",
        text: "Innerhalb von GHAR haben nur die Personen Zugriff, die Freiwillige koordinieren. In unserem Auftrag verarbeiten Dienstleister Daten: Supabase (Datenbank und Speicherung der Lebensläufe in Frankfurt am Main), Vercel (Hosting der Website), Resend (E-Mail-Versand) und unser E-Mail-Anbieter. Wir geben Bewerbungen nicht routinemäßig an andere Organisationen weiter. Ist für ein bestimmtes Projekt die Weitergabe an eine Partnerorganisation erforderlich, informieren wir Sie vorher über Empfänger und Zweck.",
      },
      {
        heading: "7. Übermittlung in Länder außerhalb der EU",
        text: "Einige unserer Dienstleister haben ihren Sitz in den USA, sodass Daten auch dort verarbeitet werden können. Eine Übermittlung erfolgt nur unter den Voraussetzungen der Art. 44 ff. DSGVO, zum Beispiel auf Grundlage des EU-U.S. Data Privacy Framework oder der EU-Standardvertragsklauseln. Nähere Informationen zu diesen Garantien erhalten Sie auf Anfrage.",
      },
      {
        heading: "8. Wie lange wir Ihre Daten speichern",
        items: [
          "Wenn wir Ihnen keine Aufgabe anbieten können: bis 6 Monate nach unserer Entscheidung",
          "Wenn Sie der Speicherung für künftige Einsatzmöglichkeiten zugestimmt haben: bis zu 2 Jahre oder bis zu Ihrem Widerruf",
          "Wenn Sie sich bei uns engagieren: für die Dauer Ihrer Tätigkeit und danach nur, solange gesetzliche Pflichten bestehen oder Rechtsansprüche möglich sind",
          "Wenn Sie Ihre Bewerbung zurückziehen: Wir löschen Ihre Daten unverzüglich, sofern keine gesetzliche Aufbewahrungspflicht besteht",
        ],
      },
      {
        heading: "9. Ihre Rechte",
        text: "Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit. Einer Verarbeitung, die auf unseren berechtigten Interessen beruht, können Sie jederzeit aus Gründen widersprechen, die sich aus Ihrer besonderen Situation ergeben. Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Eine E-Mail an info@ghar-ngo.com genügt.",
      },
      {
        heading: "10. Beschwerderecht",
        text: `Sie können sich bei einer Datenschutzaufsichtsbehörde beschweren, zum Beispiel bei der für uns zuständigen: Der Landesbeauftragte für Datenschutz und Informationsfreiheit der Freien Hansestadt Bremen, ${authority}.`,
      },
      {
        heading: "11. Müssen Sie diese Daten angeben?",
        text: "Gesetzlich sind Sie dazu nicht verpflichtet. Ohne die mit * gekennzeichneten Angaben können wir Ihre Bewerbung jedoch nicht bearbeiten. Die Einwilligung zur Speicherung für künftige Einsatzmöglichkeiten ist freiwillig und hat keinen Einfluss auf Ihre Bewerbung. Eine automatisierte Entscheidungsfindung oder Profiling findet nicht statt.",
      },
    ],
  },
  ar: {
    title: "إشعار خصوصية المتطوعين",
    updated: "آخر تحديث: 28 ديسمبر 2026",
    policyLink: "سياسة الخصوصية العامة",
    close: "إغلاق",
    sections: [
      {
        heading: "1. من نحن",
        text: `الجهة المسؤولة عن معالجة البيانات الشخصية للراغبين في التطوع معنا هي \u2066German Humanitarian Relief Organization e.V. (GHAR e.V.)\u2069، وعنوانها \u2066${address}\u2069، ألمانيا، ويمثلها مجلس الإدارة. للتواصل بشأن كل ما يتعلق بالخصوصية: info@ghar-ngo.com.`,
      },
      {
        heading: "2. البيانات التي نجمعها",
        items: [
          "الاسم والبريد الإلكتروني ورقم الهاتف وبلد الإقامة",
          "مجال التخصص وأوقات التوفر ورسالتك إلينا",
          "سيرتك الذاتية، ورابط حسابك على LinkedIn أو Xing إن أضفته",
          "للمتطوعين الطبيين أيضاً: المهنة والتخصص الطبي، والجنسية، وسنوات الخبرة المهنية، والخبرات الإنسانية السابقة",
        ],
      },
      {
        heading: "3. ما نرجو عدم إرساله",
        text: "يرجى عدم إرسال صور جواز السفر أو الشهادات أو أي وثائق حساسة أخرى في هذه المرحلة، وعدم ذكر معلومات عن الصحة أو الدين أو الآراء السياسية في السيرة الذاتية. لا نطلب وثائق إضافية إلا عندما تستلزمها مهمة أو مشروع محدد.",
      },
      {
        heading: "4. لماذا نستخدم بياناتك",
        items: [
          "دراسة طلبك والتواصل معك بشأنه",
          "اختيار المتطوعين المناسبين لأنشطتنا ومشاريعنا الإنسانية",
          "تنظيم العمل التطوعي وتنسيقه",
          "الجنسية: لتقييم متطلبات الدخول والتأشيرة والأمن في حال وجود مهام محتملة خارج البلاد",
        ],
      },
      {
        heading: "5. الأساس القانوني",
        text: "نعالج طلبك لأنك طلبت منا النظر في انضمامك كمتطوع (المادة 6 فقرة 1 حرف ب من اللائحة العامة لحماية البيانات GDPR)، واستناداً إلى مصلحتنا المشروعة في تنظيم عملنا التطوعي والدفاع عن أنفسنا أمام المطالبات القانونية (المادة 6 فقرة 1 حرف و). ولا نحتفظ ببياناتك لفرص مستقبلية إلا بموافقتك (المادة 6 فقرة 1 حرف أ).",
      },
      {
        heading: "6. من يطّلع على بياناتك",
        text: "داخل غار، لا يطّلع على بياناتك إلا القائمون على تنسيق المتطوعين. ويعالج مزودو الخدمات البيانات نيابةً عنا: Supabase (قاعدة البيانات وحفظ السير الذاتية في فرانكفورت، ألمانيا)، وVercel (استضافة الموقع)، وResend (إرسال البريد الإلكتروني)، ومزود بريدنا الإلكتروني. لا نشارك الطلبات بصورة اعتيادية مع منظمات أخرى. وإذا استلزم مشروع محدد مشاركة بياناتك مع منظمة شريكة، فسنبلغك مسبقاً بالجهة المستلمة والغرض.",
      },
      {
        heading: "7. نقل البيانات خارج الاتحاد الأوروبي",
        text: "يقع مقر بعض مزودي خدماتنا في الولايات المتحدة الأمريكية، ولذلك قد تُعالج البيانات هناك أيضاً. لا يتم هذا النقل إلا وفق شروط المادة 44 وما بعدها من اللائحة، مثلاً على أساس إطار خصوصية البيانات بين الاتحاد الأوروبي والولايات المتحدة أو البنود التعاقدية القياسية للاتحاد الأوروبي. ويمكنك طلب مزيد من المعلومات عن هذه الضمانات.",
      },
      {
        heading: "8. مدة الاحتفاظ ببياناتك",
        items: [
          "إذا لم نتمكن من عرض مهمة عليك: حتى 6 أشهر بعد قرارنا",
          "إذا وافقت على الاحتفاظ ببياناتك لفرص مستقبلية: حتى سنتين، أو إلى أن تسحب موافقتك",
          "إذا تطوعت معنا: طوال فترة تطوعك، وبعدها فقط ما دام القانون يلزمنا بذلك أو كانت المطالبات القانونية ممكنة",
          "إذا سحبت طلبك: نحذف بياناتك دون تأخير، ما لم يلزمنا القانون بالاحتفاظ بها",
        ],
      },
      {
        heading: "9. حقوقك",
        text: "لديك الحق في الاطلاع على بياناتك وتصحيحها وحذفها وتقييد معالجتها والحصول عليها بصيغة قابلة للنقل. ويمكنك في أي وقت، لأسباب تتعلق بوضعك الخاص، الاعتراض على المعالجة المستندة إلى مصالحنا المشروعة. كما يمكنك سحب موافقتك في أي وقت بأثر يسري على المستقبل. ويكفي إرسال رسالة إلى info@ghar-ngo.com.",
      },
      {
        heading: "10. حق تقديم شكوى",
        text: `يمكنك تقديم شكوى إلى هيئة حماية البيانات، ومنها الهيئة المختصة بنا: Der Landesbeauftragte für Datenschutz und Informationsfreiheit der Freien Hansestadt Bremen، ${authority}.`,
      },
      {
        heading: "11. هل تقديم هذه البيانات إلزامي؟",
        text: "لا يلزمك القانون بذلك، لكن لا يمكننا دراسة طلبك من دون الحقول المشار إليها بعلامة *. والموافقة على الاحتفاظ ببياناتك لفرص مستقبلية اختيارية ولا تؤثر في طلبك. ولا نستخدم اتخاذ القرارات الآلي أو التنميط.",
      },
    ],
  },
};
