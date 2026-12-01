import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../design-system/primitives';
import { VehicleItem } from './CatalogPage';

export const HomePage: React.FC<{ featuredVehicles: VehicleItem[] }> = ({
  featuredVehicles,
}) => {
  return (
    <main>
      {/* Hero sobre sans dégradé ni superposition décorative */}
      <section className="bg-white border-b border-[#E4E4E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F4C81]">
              Mobilité professionnelle & événementielle
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] leading-[1.15]">
              Louez un véhicule inspecté, en conduite libre ou avec chauffeur certifié.
            </h1>
            <p className="mt-4 text-base text-[#52525B] leading-relaxed">
              Berlines exécutives, SUV tout-terrain, pick-up utilitaires et minibus disponibles
              avec tarification transparente et suivi en temps réel.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/catalogue">
                <Button size="lg">Explorer le catalogue</Button>
              </Link>
              <Link to="/inscription">
                <Button variant="secondary" size="lg">
                  Devenir chauffeur partenaire
                </Button>
              </Link>
            </div>
          </div>

          {/* 3 garanties opérationnelles séparées par filets sans cartes */}
          <div className="mt-16 pt-8 border-t border-[#E4E4E7] grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h2 className="text-sm font-semibold text-[#09090B]">Tarification fixe</h2>
              <p className="mt-1 text-xs text-[#52525B] leading-relaxed">
                Le montant affiché inclut l'assurance de base et le kilométrage contractuel sans
                frais cachés.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#09090B]">Chauffeurs habilités</h2>
              <p className="mt-1 text-xs text-[#52525B] leading-relaxed">
                Chaque chauffeur fait l'objet d'un contrôle rigoureux de son permis et de son
                historique avant activation.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#09090B]">Mise à disposition rapide</h2>
              <p className="mt-1 text-xs text-[#52525B] leading-relaxed">
                Retrait en agence via bon numérique QR ou livraison directe sur votre lieu de
                mission.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Aperçu direct de 3 véhicules phares */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-baseline justify-between pb-6 border-b border-[#E4E4E7]">
          <h2 className="text-lg font-semibold text-[#09090B]">Sélection de la flotte</h2>
          <Link to="/catalogue" className="text-xs font-medium text-[#0F4C81] hover:underline">
            Voir tous les véhicules
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredVehicles.slice(0, 3).map((v) => (
            <Link key={v.id} to={`/vehicules/${v.slug}`} className="group block">
              <div className="aspect-[16/10] rounded-[8px] overflow-hidden bg-[#F4F4F5] border border-[#E4E4E7]">
                <img
                  src={v.imageUrl}
                  alt={v.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#09090B]">{v.name}</h3>
                  <p className="text-xs text-[#52525B]">
                    {v.category} · {v.seats} places
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#09090B] tabular-nums">
                  {v.dailyRate.toLocaleString('fr-FR')} FCFA/j
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
};
