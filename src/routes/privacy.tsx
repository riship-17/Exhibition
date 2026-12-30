import { createFileRoute } from "@tanstack/react-router";
import { getSeller } from "../lib/api/plan.functions";
import { SiteFoot, SiteTop } from "../ui/kit";

export const Route = createFileRoute("/privacy")({ loader: () => getSeller(), head: () => ({ meta: [{ title: "Privacy, Stallcard" }] }), component: Privacy });
const S = ({ t, children }: { t: string; children: string }) => <section className="stack" style={{ gap: 6 }}><h2>{t}</h2><p>{children}</p></section>;
function Privacy() {
  const d = Route.useLoaderData();
  return (
    <><SiteTop inside={d.inside} /><main className="wrap stack-l" style={{ paddingTop: 56, maxWidth: 720 }}><h1>Privacy</h1>
      <S t="Who can see your visitors">Only people signed in to your company's portal. Everyone in your team sees every visitor, card photo, note and voice note. Other companies can't.</S>
      <S t="What the owner of Stallcard sees">Your company's name, the contact person and number, how many people and visitors your account has, when it was last used, and your payments. The owner's page doesn't show who your visitors are.</S>
      <S t="Reading the card">The photo is read on the phone itself. After you save, the photo, details and any voice note are stored in your portal so the rest of your team can see them.</S>
      <S t="On the phone">Entries wait on the phone when there is no signal, and the last list you opened is kept so you can see it offline. Signing out clears that list. Entries that haven't been sent yet stay until someone from your team signs in on that phone.</S>
      <S t="Your visitors' details">You are responsible for the details you collect. Use them for the reason the person gave you their card, and delete an entry if they ask.</S>
      <S t="Voice notes">The microphone is on only while you see the recording timer. If the visitor is speaking too, tell them you are recording.</S>
      <S t="Passwords and cookies">Passwords are stored in a scrambled form that can't be read back. The only cookie keeps you signed in. Your network address is stored scrambled for a while to stop repeated sign-in attempts.</S>
      <S t="Accuracy">The reader can make mistakes, so check numbers and emails before you rely on them. Fields it is unsure about are marked, but others can be wrong too.</S>
      <S t="Leaving">The person who created the account can delete it from Settings. That removes every exhibition, visitor, card photo, voice note and sign-in. Records of payments you made are kept, because the seller needs them for accounts.</S></main><SiteFoot more={d.ready} /></>
  );
}
