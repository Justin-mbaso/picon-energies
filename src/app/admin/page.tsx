import { currentEditor, authConfigured } from "@/lib/studio/auth";
import { Studio } from "@/components/studio/studio";
import "./studio.css";
import "../insights/insights.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Picon Content Studio" };
export default async function AdminPage() {
  const editor = await currentEditor();
  if (!editor) return <main id="main-content" className="studio-login"><div className="studio-login__card"><img src="/images/picon-logo-2.png" alt="Picon" /><p className="studio-eyebrow">PICON ENERGIES</p><h1>Content Studio</h1><p>Sign in with an approved GitHub account to manage Picon Insights.</p>{authConfigured() ? <a className="studio-button" href="/api/studio/auth/login">Sign in with GitHub</a> : <p role="status" className="studio-alert">Studio authentication is not configured yet. Add the required server-side variables to enable sign in.</p>}</div></main>;
  return <main id="main-content" className="studio-page"><Studio editorName={editor.login} /></main>;
}
