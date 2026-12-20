const NOTICES: Record<string, string> = {
  created: "Enregistrement ajouté.",
  account: "Compte créé. La personne peut se connecter avec l'e-mail et le mot de passe choisis.",
  published: "Véhicule publié.",
  unpublished: "Véhicule retiré du catalogue.",
  saved: "Modification enregistrée.",
  conflict: "Ces dates chevauchent une location confirmée ou déjà en cours.",
  "vehicle-blocked": "Ce véhicule est vendu ou indisponible. La réservation n'a pas changé de statut.",
  availability: "Le statut est enregistré, mais la disponibilité du véhicule n'a pas changé.",
  "maintenance-cost": "L'intervention est enregistrée, mais son coût n'a pas été ajouté aux dépenses.",
  photo: "Le véhicule est enregistré, mais au moins une photo n'a pas été stockée.",
  photos: "Photos ajoutées.",
  cover: "Photo de couverture mise à jour.",
  "photo-removed": "Photo retirée.",
  deleted: "Véhicule supprimé.",
  "rental-deleted": "Réservation supprimée.",
  blocked: "Ce véhicule est lié à une demande. Retirez d'abord les demandes associées.",
  storage: "Le véhicule est enregistré. Le bucket vehicle-images est absent dans Supabase Storage.",
  forbidden: "Action non autorisée.",
  failed: "L'enregistrement n'a pas abouti.",
  partial: "La vente est enregistrée, mais la disponibilité du véhicule n'a pas changé.",
};

export function noticeMessage(value: string | string[] | undefined) {
  const code = Array.isArray(value) ? value[0] : value;

  if (!code) {
    return undefined;
  }

  return NOTICES[code];
}

export function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
