// Puja & Homam: a self-contained world with its own shell and routes under /puja-homam.
import { Routes, Route, Navigate } from "react-router-dom";
import { PujaShell } from "@/components/puja/PujaShell";
import PujaHome from "./PujaHome";
import { PujaList, PujaDetail } from "./PujaCatalog";
import PujaBook from "./PujaBook";
import { Chadhava, Pandit } from "./PujaServices";
import { PujaCalendar, PujaGuide, PujaBookings } from "./PujaInfo";

export default function PujaWorld() {
  return (
    <PujaShell>
      <Routes>
        <Route index element={<PujaHome />} />
        <Route path="pujas" element={<PujaList />} />
        <Route path="p/:slug" element={<PujaDetail />} />
        <Route path="book/:slug" element={<PujaBook />} />
        <Route path="chadhava" element={<Chadhava />} />
        <Route path="pandit" element={<Pandit />} />
        <Route path="calendar" element={<PujaCalendar />} />
        <Route path="guide" element={<PujaGuide />} />
        <Route path="bookings" element={<PujaBookings />} />
        <Route path="*" element={<Navigate to="/puja-homam" replace />} />
      </Routes>
    </PujaShell>
  );
}
