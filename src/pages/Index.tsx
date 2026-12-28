import { useEffect } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { Hero } from "@/components/sections/Hero";
import { BookTeaser } from "@/components/sections/BookTeaser";
import { Experience } from "@/components/sections/Experience";
import { Projects } from "@/components/sections/Projects";
import { Skills } from "@/components/sections/Skills";
import { Certifications } from "@/components/sections/Certifications";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { trackRecruiterModeOpen } from "@/lib/analytics";

const Index = () => {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "recruiter") trackRecruiterModeOpen("direct_link");
  }, []);
  return (
    <SiteLayout>
      <Hero />
      <BookTeaser />
      <About />
      <Experience />
      <Projects />
      <Skills />
      <Certifications />
      <Contact />
    </SiteLayout>
  );
};

export default Index;
