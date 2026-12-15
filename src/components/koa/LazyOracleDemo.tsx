import { lazy, Suspense, useEffect, useRef, useState } from "react";

const PublicOracleDemo = lazy(() =>
  import("./PublicOracleDemo").then((m) => ({ default: m.PublicOracleDemo })),
);

/**
 * Demo del Oráculo bajo el pliegue de la portada: su código (formulario, zod, portadas,
 * consentimiento) solo se descarga cuando el lector se acerca a esta sección, no en la
 * primera carga. Mientras tanto se reserva el mismo espacio para no mover el diseño.
 */
export function LazyOracleDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const placeholder = (
    <section className="border-t border-border py-10" id="oraculo-demo" style={{ minHeight: 320 }}>
      <h2>Prueba el Oráculo</h2>
    </section>
  );
  return (
    <div ref={ref}>
      {near ? <Suspense fallback={placeholder}><PublicOracleDemo /></Suspense> : placeholder}
    </div>
  );
}
