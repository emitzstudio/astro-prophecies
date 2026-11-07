import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import Index from "./pages/Index";
const UniHome = lazy(() => import("./pages/university/UniHome"));
const UniCourses = lazy(() => import("./pages/university/UniCourses"));
const UniCourse = lazy(() => import("./pages/university/UniCourse"));
const UniCertificates = lazy(() => import("./pages/university/UniCertificates"));
const UniAdmissions = lazy(() => import("./pages/university/UniAdmissions"));
import NotFound from "./pages/NotFound";
import { LockedPage } from "@/components/Locked";
import { LOCKED_PREFIXES } from "@/config/locked";
import { LanguageProvider } from "@/lib/i18n";
import { PageTranslator } from "@/lib/pageTranslate";
import { AuthProvider } from "@/hooks/useAuth";
import { RequireAdmin } from "@/components/RequireAdmin";
import { UsageTracker } from "@/components/UsageTracker";
const AdminUsage = lazy(() => import("./pages/AdminUsage"));
import { AccountProvider } from "@/hooks/useAccount";
const HelpWidget = lazy(() => import("@/components/HelpWidget").then((m) => ({ default: m.HelpWidget })));
const NumerologyStudio = lazy(() => import("./pages/software/NumerologyStudio"));
const VastuStudio = lazy(() => import("./pages/software/VastuStudio"));
const GraphologyStudio = lazy(() => import("./pages/software/GraphologyStudio"));
const PalmistryStudio = lazy(() => import("./pages/software/PalmistryStudio"));
const TarotStudio = lazy(() => import("./pages/software/TarotStudio"));
const WesternStudio = lazy(() => import("./pages/software/WesternStudio"));
const BaziStudio = lazy(() => import("./pages/software/BaziStudio"));
const HellenisticStudio = lazy(() => import("./pages/software/HellenisticStudio"));
const MatchStudio = lazy(() => import("./pages/software/MatchStudio"));
const PrashnaStudio = lazy(() => import("./pages/software/PrashnaStudio"));
const KpStudio = lazy(() => import("./pages/software/KpStudio"));
const NadiStudio = lazy(() => import("./pages/software/NadiStudio"));

/** Old web-tool addresses now open the matching software window, keeping any chart details in the link. */
function ToSoftware({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

function StudioLoading() {
  return <div className="grid min-h-screen place-items-center bg-[#F7F2E8] text-sm text-plum/70">Opening software…</div>;
}

function FloatingHelp() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/chat") || pathname.startsWith("/auth") || pathname.startsWith("/software/")) return null;
  return <Suspense fallback={null}><HelpWidget /></Suspense>;
}

const NationsHub = lazy(() => import("./pages/Nations").then((m) => ({ default: m.NationsHub })));
const PartiesHub = lazy(() => import("./pages/Nations").then((m) => ({ default: m.PartiesHub })));
const PartyPage = lazy(() => import("./pages/Nations").then((m) => ({ default: m.PartyPage })));
const NationPage = lazy(() => import("./pages/Nations").then((m) => ({ default: m.NationPage })));
const FamousHub = lazy(() => import("./pages/Famous").then((m) => ({ default: m.FamousHub })));
const FamousPersonPage = lazy(() => import("./pages/Famous").then((m) => ({ default: m.FamousPersonPage })));
const Panchang = lazy(() => import("./pages/Tools").then((m) => ({ default: m.Panchang })));
const CalculatorsHub = lazy(() => import("./pages/Calculators").then((m) => ({ default: m.CalculatorsHub })));
const CalculatorPage = lazy(() => import("./pages/Calculators").then((m) => ({ default: m.CalculatorPage })));
const ChakrasHub = lazy(() => import("./pages/Chakras").then((m) => ({ default: m.ChakrasHub })));
const TarotHub = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotHub })));
const TarotRead = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotRead })));
const TarotResult = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotResult })));
const TarotCards = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotCards })));
const TarotCardDetail = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotCardDetail })));
const TarotLearn = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotLearn })));
const TarotQuiz = lazy(() => import("./pages/Tarot").then((m) => ({ default: m.TarotQuiz })));
const VedicHub = lazy(() => import("./pages/Traditions").then((m) => ({ default: m.VedicHub })));
const Remedies = lazy(() => import("./pages/Remedies"));
const LearnArticle = lazy(() => import("./pages/Learn").then((m) => ({ default: m.LearnArticle })));
const Consult = lazy(() => import("./pages/Services").then((m) => ({ default: m.Consult })));
const MyCharts = lazy(() => import("./pages/MyCharts"));
const LegalHub = lazy(() => import("./pages/Legal").then((m) => ({ default: m.LegalHub })));
const LegalDoc = lazy(() => import("./pages/Legal").then((m) => ({ default: m.LegalDoc })));
const YogaDetail = lazy(() => import("./pages/YogaDetail"));
const LibraryHub = lazy(() => import("./pages/Library").then((m) => ({ default: m.LibraryHub })));
const LibraryBookPage = lazy(() => import("./pages/Library").then((m) => ({ default: m.LibraryBookPage })));
const LibraryReader = lazy(() => import("./pages/Library").then((m) => ({ default: m.LibraryReader })));
const LibrarySubject = lazy(() => import("./pages/LibrarySubjects").then((m) => ({ default: m.LibrarySubject })));
const ChatPage = lazy(() => import("./pages/Chat"));
const AskPage = lazy(() => import("./pages/Ask"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const SoftwareHub = lazy(() => import("./pages/software/SoftwareHub"));
const VarshaphalStudio = lazy(() => import("./pages/software/VarshaphalStudio"));
const LalKitabStudio = lazy(() => import("./pages/software/LalKitabStudio"));
const Reports = lazy(() => import("./pages/Reports"));
const AstrologyStudio = lazy(() => import("./pages/software/AstrologyStudio"));

import { RouteSeo } from "./components/RouteSeo";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
    <AuthProvider>
    <TooltipProvider>
      <Toaster />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AccountProvider>
        <UsageTracker />
        <RouteSeo />
        <Suspense fallback={<div className="min-h-screen bg-cream" aria-busy />}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/kundli" element={<ToSoftware to="/software/astrology" />} />
          <Route path="/kundli/new" element={<ToSoftware to="/software/astrology" />} />
          <Route path="/matching" element={<ToSoftware to="/software/matching" />} />
          <Route path="/panchang" element={<Panchang />} />
          <Route path="/calculators" element={<CalculatorsHub />} />
          <Route path="/calculators/:slug" element={<CalculatorPage />} />
          <Route path="/chakras" element={<ChakrasHub />} />
          <Route path="/numerology" element={<ToSoftware to="/software/numerology" />} />
          <Route path="/tarot" element={<TarotHub />} />
          <Route path="/tarot/read/:id" element={<TarotRead />} />
          <Route path="/tarot/reading/:id" element={<TarotResult />} />
          <Route path="/tarot/cards" element={<TarotCards />} />
          <Route path="/tarot/cards/:suit" element={<TarotCards />} />
          <Route path="/tarot/card/:slug" element={<TarotCardDetail />} />
          <Route path="/tarot/learn" element={<TarotLearn />} />
          <Route path="/tarot/quiz" element={<TarotQuiz />} />
          <Route path="/vedic" element={<VedicHub />} />
          <Route path="/kp" element={<ToSoftware to="/software/kp" />} />
          <Route path="/western" element={<ToSoftware to="/software/western" />} />
          <Route path="/chinese" element={<ToSoftware to="/software/chinese" />} />
          <Route path="/hellenistic" element={<ToSoftware to="/software/hellenistic" />} />
          <Route path="/nadi" element={<ToSoftware to="/software/nadi" />} />
          <Route path="/vastu" element={<ToSoftware to="/software/vastu" />} />
          <Route path="/prashna" element={<ToSoftware to="/software/prashna" />} />
          <Route path="/software" element={<SoftwareHub />} />
          <Route path="/software/astrology" element={<AstrologyStudio />} />
          <Route path="/software/numerology" element={<Suspense fallback={<StudioLoading />}><NumerologyStudio /></Suspense>} />
          <Route path="/software/graphology" element={<Suspense fallback={<StudioLoading />}><GraphologyStudio /></Suspense>} />
          <Route path="/software/vastu" element={<Suspense fallback={<StudioLoading />}><VastuStudio /></Suspense>} />
          <Route path="/software/tarot" element={<Suspense fallback={<StudioLoading />}><TarotStudio /></Suspense>} />
          <Route path="/software/western" element={<Suspense fallback={<StudioLoading />}><WesternStudio /></Suspense>} />
          <Route path="/software/chinese" element={<Suspense fallback={<StudioLoading />}><BaziStudio /></Suspense>} />
          <Route path="/software/hellenistic" element={<Suspense fallback={<StudioLoading />}><HellenisticStudio /></Suspense>} />
          <Route path="/software/matching" element={<Suspense fallback={<StudioLoading />}><MatchStudio /></Suspense>} />
          <Route path="/software/prashna" element={<Suspense fallback={<StudioLoading />}><PrashnaStudio /></Suspense>} />
          <Route path="/software/kp" element={<Suspense fallback={<StudioLoading />}><KpStudio /></Suspense>} />
          <Route path="/software/varshaphal" element={<Suspense fallback={<StudioLoading />}><VarshaphalStudio /></Suspense>} />
          <Route path="/reports" element={<RequireAdmin><Reports /></RequireAdmin>} />
          <Route path="/software/lalkitab" element={<Suspense fallback={<StudioLoading />}><LalKitabStudio /></Suspense>} />
          <Route path="/software/nadi" element={<Suspense fallback={<StudioLoading />}><NadiStudio /></Suspense>} />
          <Route path="/astrology/vedic-kundli" element={<Navigate to="/software/astrology" replace />} />
          <Route path="/astrology/kp-system" element={<Navigate to="/software/kp" replace />} />
          <Route path="/astrology/western" element={<Navigate to="/software/western" replace />} />
          <Route path="/astrology/chinese-bazi" element={<Navigate to="/software/chinese" replace />} />
          <Route path="/astrology/lal-kitab" element={<Navigate to="/software/lalkitab" replace />} />
          <Route path="/astrology/prashna-horary" element={<Navigate to="/software/prashna" replace />} />
          <Route path="/astrology/numerology" element={<Navigate to="/software/numerology" replace />} />
          <Route path="/software/palmistry" element={<Suspense fallback={<StudioLoading />}><PalmistryStudio /></Suspense>} />
          <Route path="/astrology/palmistry" element={<Navigate to="/software/palmistry" replace />} />
          <Route path="/astrology/graphology" element={<Navigate to="/software/graphology" replace />} />
          <Route path="/predictions/celebrity" element={<Navigate to="/famous" replace />} />
          <Route path="/predictions/country" element={<Navigate to="/nations" replace />} />
          <Route path="/predictions/state" element={<Navigate to="/nations" replace />} />
          <Route path="/predictions/political-party" element={<Navigate to="/parties" replace />} />
          <Route path="/research" element={<Navigate to="/software/astrology?tab=finder" replace />} />
          <Route path="/guhya" element={<Navigate to="/software/astrology?tab=finder" replace />} />
          <Route path="/yogas/:slug" element={<YogaDetail />} />
          <Route path="/nations" element={<NationsHub />} />
          <Route path="/nations/:slug" element={<NationPage />} />
          <Route path="/parties" element={<PartiesHub />} />
          <Route path="/parties/:slug" element={<PartyPage />} />
          <Route path="/famous" element={<FamousHub />} />
          <Route path="/famous/:slug" element={<FamousPersonPage />} />
          <Route path="/remedies" element={<Remedies />} />
          <Route path="/library" element={<LibraryHub />} />
          <Route path="/library/subject/:slug" element={<LibrarySubject />} />
          <Route path="/library/:slug" element={<LibraryBookPage />} />
          <Route path="/library/:slug/read" element={<LibraryReader />} />
          <Route path="/learn" element={<Navigate to="/university" replace />} />
          <Route path="/university" element={<UniHome />} />
          <Route path="/university/courses" element={<UniCourses />} />
          <Route path="/university/course/:slug" element={<UniCourse />} />
          <Route path="/university/certificates" element={<UniCertificates />} />
          <Route path="/university/admissions" element={<UniAdmissions />} />
          <Route path="/learn/:slug" element={<LearnArticle />} />
          <Route path="/consult" element={<RequireAdmin><Consult /></RequireAdmin>} />
          {/* Closed sections (src/config/locked.ts): their pages are not even in the bundle. */}
          {LOCKED_PREFIXES.flatMap((b) => [
            <Route key={b} path={b} element={<LockedPage />} />,
            <Route key={b + "/*"} path={b + "/*"} element={<LockedPage />} />,
          ])}
          <Route path="/account" element={<MyCharts />} />
          <Route path="/legal" element={<LegalHub />} />
          <Route path="/legal/:doc" element={<LegalDoc />} />
          <Route path="/admin/usage" element={<RequireAdmin><AdminUsage /></RequireAdmin>} />
          <Route path="/chat" element={<RequireAdmin><ChatPage /></RequireAdmin>} />
          <Route path="/ask" element={<AskPage />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        <FloatingHelp />
        <PageTranslator />
      </AccountProvider>
      </BrowserRouter>
    </TooltipProvider>
    </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
