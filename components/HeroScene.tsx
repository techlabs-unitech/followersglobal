"use client";
import dynamic from "next/dynamic";

// Three.js loads only in the browser, after the page is usable.
const HeroScene = dynamic(() => import("./Scene"), { ssr: false, loading: () => null });
export default HeroScene;
