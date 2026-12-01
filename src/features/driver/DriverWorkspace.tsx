import React, { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Button, EmptyState, StatusIndicator } from '../../design-system/primitives';

export interface DriverMission {
  id: string;
  reference: string;
  clientName: string;
  clientPhone: string;
  vehicleName: string;
  plateNumber: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  earnings: number;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
}

export const DriverWorkspace: React.FC<{
  missions: DriverMission[];
  onToggleAvailability: (available: boolean) => Promise<void>;
  onUpdateMissionStatus: (missionId: string, nextStatus: 'IN_PROGRESS' | 'COMPLETED') => Promise<void>;
}> = ({ missions, onToggleAvailability, onUpdateMissionStatus }) => {
  const { user, logout } = useAuth();
  const [isAvailable, setIsAvailable] = useState(true);
  const [updating, setUpdating] = useState(false);

  const activeMission = missions.find((m) =>
    ['ASSIGNED', 'IN_PROGRESS'].includes(m.status)
  );
  const completedMissions = missions.filter((m) => m.status === 'COMPLETED');
  const totalEarnings = completedMissions.reduce((acc, m) => acc + m.earnings, 0);

  const handleAvailabilityChange = async () => {
    setUpdating(true);
    try {
      const next = !isAvailable;
      await onToggleAvailability(next);
      setIsAvailable(next);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-12">
      <header className="bg-white border-b border-[#E4E4E7]">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div>
            <span className="text-sm font-semibold text-[#09090B]">
              AUTO<span className="text-[#0F4C81]">FLEET</span> · Chauffeur
            </span>
          </div>
          <Button variant="ghost" size="sm" onClick={logout}>
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Bandeau de service & revenus */}
        <section className="bg-white border border-[#E4E4E7] rounded-[8px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#71717A]">Chauffeur habilité</p>
            <h1 className="text-base font-semibold text-[#09090B]">
              {user?.firstName} {user?.lastName}
            </h1>
            <p className="mt-1 text-xs text-[#52525B] tabular-nums">
              Cumul prestations validées :{' '}
              <strong className="text-[#09090B]">
                {totalEarnings.toLocaleString('fr-FR')} FCFA
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <StatusIndicator
              tone={isAvailable ? 'success' : 'neutral'}
              label={isAvailable ? 'En service' : 'Hors service'}
            />
            <Button
              variant="secondary"
              size="sm"
              isLoading={updating}
              onClick={handleAvailabilityChange}
            >
              {isAvailable ? 'Passer hors service' : 'Activer la disponibilité'}
            </Button>
          </div>
        </section>

        {/* Mission en cours */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#52525B] mb-3">
            Mission en cours
          </h2>
          {!activeMission ? (
            <EmptyState
              title="Aucune mission assignée"
              description="Gardez votre disponibilité activée pour recevoir la prochaine affectation."
            />
          ) : (
            <div className="bg-white border border-[#E4E4E7] rounded-[8px] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-[#71717A]">
                    #{activeMission.reference}
                  </span>
                  <h3 className="text-base font-semibold text-[#09090B] mt-0.5">
                    {activeMission.vehicleName} ({activeMission.plateNumber})
                  </h3>
                </div>
                <StatusIndicator
                  tone={activeMission.status === 'IN_PROGRESS' ? 'warning' : 'success'}
                  label={
                    activeMission.status === 'IN_PROGRESS' ? 'Course démarrée' : 'Planifiée'
                  }
                />
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E4E4E7] text-xs">
                <div>
                  <dt className="text-[#71717A]">Passager / Client</dt>
                  <dd className="mt-0.5 font-medium text-[#09090B]">
                    {activeMission.clientName} · {activeMission.clientPhone}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#71717A]">Prise en charge</dt>
                  <dd className="mt-0.5 font-medium text-[#09090B]">
                    {activeMission.pickupLocation}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#71717A]">Créneau</dt>
                  <dd className="mt-0.5 text-[#09090B]">
                    {activeMission.startDate} → {activeMission.endDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#71717A]">Rémunération mission</dt>
                  <dd className="mt-0.5 font-semibold text-[#09090B] tabular-nums">
                    {activeMission.earnings.toLocaleString('fr-FR')} FCFA
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-[#E4E4E7] flex justify-end">
                {activeMission.status === 'ASSIGNED' ? (
                  <Button
                    onClick={() => onUpdateMissionStatus(activeMission.id, 'IN_PROGRESS')}
                  >
                    Démarrer la prise en charge
                  </Button>
                ) : (
                  <Button
                    onClick={() => onUpdateMissionStatus(activeMission.id, 'COMPLETED')}
                  >
                    Clôturer la mission
                  </Button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Historique concis */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#52525B] mb-3">
            Prestations terminées ({completedMissions.length})
          </h2>
          <div className="bg-white border border-[#E4E4E7] rounded-[8px] divide-y divide-[#E4E4E7]">
            {completedMissions.length === 0 ? (
              <p className="p-4 text-xs text-[#71717A]">Aucune prestation clôturée.</p>
            ) : (
              completedMissions.map((m) => (
                <div
                  key={m.id}
                  className="p-4 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-medium text-[#09090B]">{m.vehicleName}</span>
                    <span className="block text-[#71717A]">
                      {m.startDate} · {m.clientName}
                    </span>
                  </div>
                  <span className="font-semibold text-[#09090B] tabular-nums">
                    +{m.earnings.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
