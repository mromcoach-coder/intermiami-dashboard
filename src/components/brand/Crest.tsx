import crestUrl from "@/assets/inter-miami-crest.svg";

// Official Inter Miami CF crest (from the club's official asset CDN). Never recolour, crop or stretch it.
export function Crest({ className = "h-9 w-9" }: { className?: string }) {
  return <img src={crestUrl} alt="Inter Miami CF crest" width={800} height={800} className={`shrink-0 object-contain ${className}`} />;
}
