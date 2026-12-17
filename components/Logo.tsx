// Marca: el nombre en minúscula con un punto marrón ("el punto ciego") entre las palabras.
export function Logotipo({ className = "" }: { className?: string }) {
  return (
    <span className={`text-[17px] font-medium leading-none tracking-[-0.035em] ${className}`}>
      blind<span className="text-marron">·</span>spot
    </span>
  );
}
