/**
 * The single source of the site's legal disclaimer wording.
 * Every page and tool takes its text from here so the position stays consistent.
 * A qualified lawyer should review this wording for the owner's jurisdiction before reliance.
 */

export const DISCLAIMER_SHORT =
  "For information and education only. The content of Astro Prophecies rests on traditional belief systems, being the shastras, classical texts and knowledge transmitted by gurus, and is a directional, non-scientific discipline. No representation or warranty, express or implied, is given as to its accuracy, completeness or outcome, and nothing here is a guarantee, a statement of fact or professional advice. You must not rely on it for any financial, medical, legal or other life decision; consult a suitably qualified professional. To the fullest extent permitted by law, Astro Prophecies, its owners and contributors exclude all liability for any loss or damage arising from the use of, or reliance on, this content, which you use entirely at your own risk.";

/** Short wording with one subject-specific clause placed first. */
export const disclaim = (extra: string) => `${extra} ${DISCLAIMER_SHORT}`;

export interface LegalClause { h: string; p: string[] }

/** The full text for the Disclaimer page. */
export const DISCLAIMER_CLAUSES: LegalClause[] = [
  { h: "1. Nature of the content", p: [
    "Astro Prophecies presents astrology, numerology, tarot, palmistry, graphology, Vastu and related practices as traditional belief systems. The content is derived from the shastras, classical texts and knowledge transmitted by gurus, and is offered as a directional discipline. It is not a science in the modern empirical sense and has not been scientifically validated.",
  ] },
  { h: "2. Information and education only", p: [
    "All readings, charts, scores, reports, interpretations and any automated or AI-assisted output are provided for general information, education and personal reflection only. They are not a prediction of fact and do not establish that any event has occurred or will occur.",
  ] },
  { h: "3. No warranty and no guarantee", p: [
    "To the fullest extent permitted by law, no representation or warranty of any kind, express or implied, is made as to the accuracy, completeness, reliability, suitability, timeliness or outcome of any content, including any implied warranty of merchantability or fitness for a particular purpose. No result, benefit or outcome is guaranteed.",
  ] },
  { h: "4. Not professional advice", p: [
    "Nothing on this website constitutes medical, psychological, legal, financial, investment, tax, architectural, engineering or other professional advice. You must not make, delay or abandon any financial, medical, legal, career, relationship or other life decision in reliance on this content. Always consult a suitably qualified and licensed professional.",
    "If you are in distress or considering harming yourself, contact local emergency services or a crisis helpline immediately.",
  ] },
  { h: "5. Your responsibility", p: [
    "You access and use this website and its content entirely at your own risk and in your own discretion. You are solely responsible for any decision you take or action you omit, and for its consequences.",
  ] },
  { h: "6. Limitation of liability", p: [
    "To the fullest extent permitted by applicable law, Astro Prophecies, its owners, directors, employees, contributors and affiliates shall not be liable for any direct, indirect, incidental, consequential, special or exemplary loss or damage, including loss of money, profit, opportunity, reputation or goodwill, arising out of or in connection with the use of, or inability to use, this website or reliance on its content, even if advised of the possibility of such loss. Nothing in this notice excludes liability that cannot lawfully be excluded.",
  ] },
  { h: "7. Third-party and public-record material", p: [
    "Charts of historical figures, countries, states and political parties use public-record data for study only. They make no assertion about, and imply no endorsement of or affiliation with, any person, party or institution. Names and symbols belong to their respective owners and are shown for identification only.",
  ] },
  { h: "8. Changes", p: [
    "This notice may be updated from time to time. Continued use of the website after an update constitutes acceptance of the revised notice.",
  ] },
];
