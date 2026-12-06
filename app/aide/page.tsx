import { PHOTOS } from "@/lib/photos";

export const metadata = { title: "Aide et conditions" };

/** Conditions, confidentialité et objets interdits — texte de base à faire valider par un juriste. */
export default function Help() {
  return (
    <div className="container-g max-w-3xl py-12">
      <h1 className="text-4xl font-extrabold">Aide et conditions</h1>
      <section id="conditions" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-extrabold">Conditions d&apos;utilisation</h2>
        <ul className="mt-4 grid list-disc gap-2 ps-5 text-ink-soft">
          <li>GhaDi met en relation des expéditeurs et des transporteurs professionnels vérifiés ; le transport est réalisé par le transporteur.</li>
          <li>L&apos;expéditeur déclare honnêtement le contenu, le poids et la valeur du colis.</li>
          <li>Le transporteur n&apos;est payé qu&apos;après la saisie du code de livraison remis au destinataire.</li>
          <li>Annulation gratuite tant que le colis n&apos;est pas pris en charge ; remboursement intégral des paiements en ligne.</li>
          <li>Marge GhaDi : 20 % du prix de la livraison, incluse dans le prix affiché. Le reste est viré au transporteur dès que la livraison est confirmée par le code.</li>
        </ul>
      </section>
      <section id="confidentialite" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-extrabold">Confidentialité</h2>
        <ul className="mt-4 grid list-disc gap-2 ps-5 text-ink-soft">
          <li>Les photos de CIN ne sont visibles que par le transporteur concerné et l&apos;équipe de vérification GhaDi.</li>
          <li>Le téléphone du destinataire n&apos;est communiqué au transporteur qu&apos;après acceptation de la demande.</li>
          <li>Tu peux demander l&apos;accès, la rectification ou la suppression de tes données à tout moment.</li>
        </ul>
      </section>
      <section id="interdits" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-extrabold">Objets interdits</h2>
        <p className="mt-4 text-ink-soft">Armes et munitions, stupéfiants, produits inflammables ou explosifs, argent liquide et métaux précieux, animaux vivants, médicaments sur ordonnance, contrefaçons, tout objet dont le transport est interdit par la loi marocaine.</p>
      </section>
      <section id="credits" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-extrabold">Crédits photos</h2>
        <ul className="mt-4 grid list-disc gap-2 ps-5 text-ink-soft">
          {Object.values(PHOTOS).map((p) => (
            <li key={p.src}>
              <a href={p.page} target="_blank" rel="noopener noreferrer" className="font-semibold text-royal underline">{p.credit}</a>
              {p.place && <> — {p.place}</>} · Unsplash
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
