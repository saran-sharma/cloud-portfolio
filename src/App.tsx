import { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { RouteEffects } from "@/components/RouteEffects";
import CaseStudy from "./pages/CaseStudy.tsx";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";

// The game is optional, so visitors to the professional pages never download it.
const CityApp = lazy(() => import("./city/components/CityApp.tsx"));

const queryClient = new QueryClient();

/** The professional page. Game links from before the game had its own URL (/?mission=, /?tour=1) are forwarded. */
const HomeRoute = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const isGameLink = params.has("mission") || params.get("tour") === "1";
  if (isGameLink && params.get("mode") !== "recruiter") return <Navigate to={{ pathname: "/universe", search }} replace />;
  return <Index />;
};

const UniverseRoute = () => {
  const { search } = useLocation();
  if (new URLSearchParams(search).get("mode") === "recruiter") return <Navigate to="/" replace />;
  return <Suspense fallback={<p className="route-loading" role="status">Loading Saran Universe...</p>}><CityApp /></Suspense>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <RouteEffects />
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/work/:slug" element={<CaseStudy />} />
            <Route path="/universe" element={<UniverseRoute />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Analytics />
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
