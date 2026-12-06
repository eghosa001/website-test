import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"Matchday | Football scores",description:"A football match dashboard with fixtures and match details.",robots:{index:false,follow:false} };
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
