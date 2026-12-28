import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { userError } from "@/lib/koa-data";
import type { Book } from "@/types";
import { ErrorNotice, Modal } from "./UI";
import { StarRating } from "./StarRating";

/** Se abre sola al terminar un libro: estrellas y opinión. Siempre se puede dejar para después. */
export function FinishedReview({ book, onClose, onSaved }: { book: Book; onClose: () => void; onSaved: () => Promise<void> }) {
  const [stars, setStars] = useState(book.user_rating);
  const [review, setReview] = useState(book.user_review ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Modal title="¡Terminaste tu libro!" onClose={() => { if (!busy) onClose(); }}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError("");
        try {
          const text = review.trim();
          const { error } = await supabase.from("books")
            // Una reseña publicada antes sigue publicada; esta ventana nunca publica por su cuenta.
            .update({ user_rating: stars, user_review: text || null, ...(text ? {} : { review_public: false }) })
            .eq("id", book.id);
          if (error) throw error;
          await onSaved();
          onClose();
        } catch (err) { setError(userError(err)); setBusy(false); }
      }}>
        <div className="flex items-center gap-4">
          <img src="/koa/celebrate.webp" alt="" width={72} height={72} className="rounded-full" />
          <p><strong>{book.title}</strong><span className="koa-muted block">{book.author}</span></p>
        </div>
        <fieldset disabled={busy}>
          <legend className="mb-2">¿Cuánto te gustó?</legend>
          <StarRating value={stars} onChange={setStars} disabled={busy} />
        </fieldset>
        <label className="koa-label">Mi opinión
          <textarea className="koa-field mt-2" rows={5} maxLength={2000} value={review} onChange={(e) => setReview(e.target.value)} placeholder="Qué te dejó, qué te sobró, a quién se lo recomendarías…" />
        </label>
        <p className="koa-muted text-xs">{book.review_public ? "Tu reseña de este libro está publicada de forma anónima: los cambios también se verán." : "Es privada. Ayuda al Oráculo a conocer tus gustos."}</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="flex flex-wrap gap-3">
          <button className="koa-button" disabled={busy || (!stars && !review.trim())}>{busy ? "Guardando…" : "Guardar mi opinión"}</button>
          <button type="button" className="koa-secondary" disabled={busy} onClick={onClose}>Ahora no</button>
        </div>
        <Link to="/books/$bookId" params={{ bookId: book.id }} className="text-sm underline inline-block" onClick={onClose}>Añadir sensaciones, tier o publicar la reseña</Link>
      </form>
    </Modal>
  );
}
