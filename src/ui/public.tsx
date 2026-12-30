import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFoot, SiteTop } from "./kit";

export const Page = ({ title, inside, ready, children }: { title: string; inside: boolean; ready: boolean; children: ReactNode }) => (
  <><SiteTop inside={inside} /><main className="wrap stack-l" style={{ paddingTop: 56, maxWidth: 720 }}><h1>{title}</h1>{children}</main><SiteFoot more={ready} /></>
);
export const Part = ({ t, children }: { t: string; children: ReactNode }) => <section className="stack" style={{ gap: 6 }}><h2>{t}</h2><div className="stack" style={{ gap: 10 }}>{children}</div></section>;
export const Start = ({ inside }: { inside: boolean }) => <div><Link to={inside ? "/app" : "/start"} className="btn main">{inside ? "Open my portal" : "Create company account"}</Link></div>;
