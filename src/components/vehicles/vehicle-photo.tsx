type VehiclePhotoProps = {
  src: string;
  alt: string;
  className?: string;
};

/** Photo Supabase : l’hôte dépend du projet, il n’est pas connu au build. */
export function VehiclePhoto({ src, alt, className }: VehiclePhotoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  );
}
