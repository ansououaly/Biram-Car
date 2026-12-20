export const RENTAL_CONTRACT_VERSION = "BIRAM-LOCATION-2026-12";

export type ContractArticle = {
  title: string;
  paragraphs: string[];
};

export const RENTAL_CONTRACT_ARTICLES: ContractArticle[] = [
  {
    title: "Objet",
    paragraphs: [
      "Le présent contrat organise la location d'un véhicule sans chauffeur. Biram Car remet un véhicule au locataire pour la période convenue, contre le prix indiqué pour cette réservation.",
      "La location commence à la prise en charge du véhicule et s'achève à sa restitution, dans l'état décrit au départ.",
    ],
  },
  {
    title: "Conditions requises",
    paragraphs: [
      "Le conducteur doit avoir au moins 21 ans.",
      "Le permis de conduire doit avoir été obtenu depuis au moins 12 mois et rester valable pendant toute la location.",
      "Biram Car peut demander la présentation du permis et d'une pièce d'identité avant la remise du véhicule. Une demande en ligne ne vaut pas remise des clés.",
    ],
  },
  {
    title: "Véhicules Biram Car et véhicules de partenaires",
    paragraphs: [
      "Le parc est mixte. Le véhicule peut appartenir à Biram Car ou à un propriétaire partenaire.",
      "Dans les deux cas, la demande, la confirmation et les conditions de location sont traitées par Biram Car. Le locataire n'a pas à convenir séparément des conditions avec le propriétaire.",
    ],
  },
  {
    title: "Caution",
    paragraphs: [
      "Une caution est demandée. Son montant varie selon le véhicule et est communiqué avant le départ.",
      "La caution garantit le véhicule, les équipements, le carburant et les sommes restant dues au titre de la location.",
    ],
  },
  {
    title: "Obligations du locataire",
    paragraphs: [
      "Le locataire conduit personnellement le véhicule, ou le fait conduire par une personne qui remplit les mêmes conditions d'âge et de permis, déclarée avant le départ.",
      "Il utilise le véhicule en bon père de famille, respecte le code de la route, les limitations du véhicule et les consignes remises à la prise en charge.",
      "Il signale sans délai tout incident, voyant d'alerte, perte de clé ou impossibilité de restituer le véhicule à l'heure convenue.",
    ],
  },
  {
    title: "Interdictions",
    paragraphs: [
      "Il est interdit de sous-louer le véhicule, de le prêter à un conducteur non déclaré, de l'utiliser pour une compétition, un apprentissage de la conduite ou un transport rémunéré de personnes ou de marchandises.",
      "Il est interdit de conduire sous l'emprise d'alcool, de stupéfiants ou d'un traitement incompatible avec la conduite, et de quitter le territoire convenu sans accord préalable.",
      "Il est interdit de fumer dans le véhicule et d'y transporter une matière dangereuse.",
    ],
  },
  {
    title: "Assurance et responsabilités",
    paragraphs: [
      "Le véhicule est couvert par l'assurance associée à la location, dans les limites du contrat d'assurance en vigueur.",
      "Le locataire reste responsable des dommages, amendes, péages et mises en fourrière nés pendant la location, ainsi que de la franchise ou de la part laissée à sa charge.",
      "L'assurance ne couvre pas un usage interdit, une fausse déclaration ou la remise du véhicule à un conducteur qui ne remplit pas les conditions.",
    ],
  },
  {
    title: "Accidents et dommages",
    paragraphs: [
      "En cas d'accident, de vol ou de dégradation, le locataire prévient Biram Car dès que possible, établit le constat lorsqu'il est requis et ne fait pas réparer le véhicule sans accord.",
      "Les dommages sont évalués à la restitution ou dès leur signalement. Le locataire les prend en charge dans la limite de la caution, de la franchise et des sommes réellement dues.",
    ],
  },
  {
    title: "Carburant et kilométrage",
    paragraphs: [
      "Le véhicule est restitué avec le même niveau de carburant qu'au départ, sauf indication contraire remise à la prise en charge. La différence est facturée.",
      "Le kilométrage est relevé au départ et au retour. Tout forfait ou supplément kilométrique est celui convenu pour le véhicule, avant le départ.",
    ],
  },
  {
    title: "Restitution et retards",
    paragraphs: [
      "Le locataire restitue le véhicule au lieu, à la date et à l'heure convenus, avec les clés, les documents et les équipements reçus.",
      "Un retard est signalé avant l'heure de retour. Le temps supplémentaire peut être facturé selon le prix de la location, sans que ce paiement vaille autorisation de prolonger si le véhicule est déjà réservé.",
    ],
  },
  {
    title: "Gestion des cautions",
    paragraphs: [
      "La caution est encaissée ou autorisée au départ. Elle est restituée après contrôle du véhicule, du carburant, des équipements et des sommes dues.",
      "Biram Car peut conserver tout ou partie de la caution pour un dommage, un manque de carburant, un retard, une amende ou un impayé liés à la location. Le solde éventuel est restitué. Une somme supérieure à la caution reste due si le préjudice la dépasse.",
    ],
  },
  {
    title: "Résiliation et litiges",
    paragraphs: [
      "Biram Car peut refuser la remise du véhicule ou interrompre la location si les conditions d'âge, de permis ou d'identité ne sont pas remplies, ou si le véhicule est utilisé de façon interdite.",
      "La demande enregistrée sur le site reste en attente jusqu'à confirmation par l'équipe. Elle ne réserve pas le véhicule tant qu'elle n'est pas confirmée.",
      "En cas de désaccord, les parties cherchent d'abord une solution amiable. À défaut, le litige est soumis aux juridictions compétentes.",
    ],
  },
];
