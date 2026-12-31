import About from "@/components/About";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import Contacts from "@/components/Contacts";
import Services from "@/components/Services";
import Experience from "@/components/Experience";
import Listening from "@/components/Listening";
import { obj } from "@/data";

export default function Home() {
  return (
    <>
      <Hero {...obj} />
      <Projects />
      <About />
      <Services />
      <Experience />
      <Contacts />
      <Listening />
    </>
  );
}
