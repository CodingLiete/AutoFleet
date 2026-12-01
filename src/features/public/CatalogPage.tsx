import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, StatusIndicator } from '../../design-system/primitives';

export interface VehicleItem {
  id: string;
  slug: string;
  name: string;
  category: 'Berline' | 'SUV & 4x4' | 'Pick-up' | 'Minibus & Bus';
  transmission: 'Automatique' | 'Manuelle';
  seats: number;
  fuel: string;
  dailyRate: number;
  imageUrl: string;
  available: boolean;
  driverIncludedOption: boolean;
}

export const CatalogPage: React.FC<{ vehicles: VehicleItem[]; currency?: string }> = ({
  vehicles,
  currency = 'FCFA',
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [transmission, setTransmission] = useState<string>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc'>('price_asc');

  const categories = ['ALL', 'Berline', 'SUV & 4x4', 'Pick-up', 'Minibus & Bus'];

  const filteredVehicles = useMemo(() => {
    return vehicles
      .filter((v) => (selectedCategory === 'ALL' ? true : v.category === selectedCategory))
      .filter((v) => (transmission === 'ALL' ? true : v.transmission === transmission))
      .filter((v) => (onlyAvailable ? v.available : true))
      .sort((a, b) =>
        sortBy === 'price_asc' ? a.dailyRate - b.dailyRate : b.dailyRate - a.dailyRate
      );
  }, [vehicles, selectedCategory, transmission, onlyAvailable, sortBy]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* En-tête éditorial sobre */}
      <header className="pb-6 border-b border-[#E4E4E7] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#09090B]">
            Catalogue de la flotte
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Véhicules inspectés, disponibles en location libre ou avec chauffeur dédié.
          </p>
        </div>
        <p className="text-xs font-medium text-[#52525B] tabular-nums">
          {filteredVehicles.length} véhicule{filteredVehicles.length > 1 ? 's' : ''} affiché
          {filteredVehicles.length > 1 ? 's' : ''}
        </p>
      </header>

      {/* Barre de filtres regroupés (1 seule ligne sur desktop) */}
      <section
        aria-label="Filtres du catalogue"
        className="py-4 border-b border-[#E4E4E7] flex flex-wrap items-center justify-between gap-4"
      >
        {/* Onglets de catégorie */}
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-8 px-3 text-xs font-medium rounded-[6px] border transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#18181B] text-white border-[#18181B]'
                  : 'bg-white text-[#52525B] border-[#E4E4E7] hover:text-[#09090B]'
              }`}
            >
              {cat === 'ALL' ? 'Tous les véhicules' : cat}
            </button>
          ))}
        </div>

        {/* Contrôles secondaires regroupés */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Transmission"
            value={transmission}
            onChange={(e) => setTransmission(e.target.value)}
            className="h-8 px-2.5 text-xs bg-white border border-[#E4E4E7] rounded-[6px] text-[#09090B]"
          >
            <option value="ALL">Transmission : Toutes</option>
            <option value="Automatique">Automatique</option>
            <option value="Manuelle">Manuelle</option>
          </select>

          <select
            aria-label="Trier par tarif"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'price_asc' | 'price_desc')}
            className="h-8 px-2.5 text-xs bg-white border border-[#E4E4E7] rounded-[6px] text-[#09090B]"
          >
            <option value="price_asc">Tarif : Croissant</option>
            <option value="price_desc">Tarif : Décroissant</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#52525B] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="rounded border-[#D4D4D8]"
            />
            Disponibles immédiatement
          </label>
        </div>
      </section>

      {/* Grille produit respirante */}
      {filteredVehicles.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Aucun véhicule ne correspond à ces critères"
            description="Modifiez la catégorie ou désactivez le filtre de disponibilité immédiate."
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {filteredVehicles.map((vehicle) => (
            <article key={vehicle.id} className="group flex flex-col">
              <Link
                to={`/vehicules/${vehicle.slug}`}
                className="block overflow-hidden rounded-[8px] bg-[#F4F4F5] border border-[#E4E4E7] aspect-[16/10]"
              >
                <img
                  src={vehicle.imageUrl}
                  alt={vehicle.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </Link>

              <div className="mt-3.5 flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                    {vehicle.category}
                  </span>
                  <h2 className="text-base font-semibold text-[#09090B] mt-0.5">
                    <Link to={`/vehicules/${vehicle.slug}`} className="hover:underline">
                      {vehicle.name}
                    </Link>
                  </h2>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="text-sm font-semibold text-[#09090B]">
                    {vehicle.dailyRate.toLocaleString('fr-FR')} {currency}
                  </span>
                  <span className="block text-[11px] text-[#71717A]">par jour</span>
                </div>
              </div>

              {/* Spécifications essentielles en ligne sans cartes */}
              <div className="mt-2.5 pt-2.5 border-t border-[#E4E4E7] flex items-center justify-between text-xs text-[#52525B]">
                <span>
                  {vehicle.transmission} · {vehicle.seats} places · {vehicle.fuel}
                </span>
                <StatusIndicator
                  tone={vehicle.available ? 'success' : 'neutral'}
                  label={vehicle.available ? 'Disponible' : 'Réservé'}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};
