import { Hero } from "@/components/sections/Hero";
import { Philosophy } from "@/components/sections/Philosophy";
import { Collection } from "@/components/sections/Collection";
import { MaterialLab } from "@/components/sections/MaterialLab";
import { Runway } from "@/components/sections/Runway";
import { Manifesto } from "@/components/sections/Manifesto";
import { FinalReveal } from "@/components/sections/FinalReveal";

export default function Home() {
  return (
    <main>
      <Hero />
      <Philosophy />
      <Collection />
      <MaterialLab />
      <Runway />
      <Manifesto />
      <FinalReveal />
    </main>
  );
}
