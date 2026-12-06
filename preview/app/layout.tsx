import type { Metadata } from "next";
import "../../app/globals.css";
export const metadata:Metadata={title:"Matchday | Interactive football dashboard preview",description:"Fictional football demo for interface review.",robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
