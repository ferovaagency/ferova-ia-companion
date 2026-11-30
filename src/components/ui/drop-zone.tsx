import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Ban, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

// Zona para soltar archivos (inspirada en «Drop Zone» de aadixc0de / chatcn):
// arrastrar o tocar para elegir, con estados claros para arrastrando, tipo no permitido
// y demasiados archivos. El archivo se valida otra vez al soltarlo, nunca solo al arrastrar.
type DragState = { kind: "idle" } | { kind: "ok"; count: number } | { kind: "type" } | { kind: "many"; count: number };

function matches(file: { type: string; name?: string }, accept: string[]) {
  return accept.some((rule) => {
    if (rule.startsWith(".")) return !!file.name && file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith("/*")) return file.type.startsWith(rule.slice(0, -1));
    return file.type === rule;
  });
}

export function DropZone({
  accept,
  maxFiles = 1,
  title,
  hint,
  typeLabel,
  disabled = false,
  icon,
  onFiles,
  className,
}: {
  accept: string[];
  maxFiles?: number;
  title: string;
  hint?: string;
  typeLabel: string;
  disabled?: boolean;
  icon?: ReactNode;
  onFiles: (files: File[]) => void;
  className?: string;
}) {
  const depth = useRef(0);
  const id = useId();
  const [drag, setDrag] = useState<DragState>({ kind: "idle" });
  const [error, setError] = useState("");
  const mimeRules = accept.filter((a) => !a.startsWith("."));

  function inspect(e: DragEvent): DragState {
    const items = [...e.dataTransfer.items].filter((i) => i.kind === "file");
    if (items.length > maxFiles) return { kind: "many", count: items.length };
    // Durante el arrastre no hay nombre de archivo; si el tipo viene vacío se revisa al soltar.
    if (items.some((i) => i.type && !matches({ type: i.type }, mimeRules))) return { kind: "type" };
    return { kind: "ok", count: items.length || 1 };
  }
  function take(list: FileList | null) {
    const files = [...(list ?? [])];
    if (!files.length) return;
    if (files.length > maxFiles) return setError(`Sube hasta ${maxFiles} ${maxFiles === 1 ? "archivo" : "archivos"} a la vez.`);
    if (files.some((f) => !matches(f, accept))) return setError(`Solo se aceptan ${typeLabel}.`);
    setError("");
    onFiles(files);
  }
  const invalid = drag.kind === "type" || drag.kind === "many";

  return (
    <div className={cn("koa-drop-wrap", className)}>
      <label
        htmlFor={id}
        className={cn("koa-drop", drag.kind !== "idle" && "dragging", invalid && "invalid", disabled && "disabled")}
        onDragEnter={(e) => {
          e.preventDefault();
          if (disabled) return;
          depth.current += 1;
          setDrag(inspect(e));
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) e.dataTransfer.dropEffect = invalid ? "none" : "copy";
        }}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (!depth.current) setDrag({ kind: "idle" });
        }}
        onDrop={(e) => {
          e.preventDefault();
          depth.current = 0;
          setDrag({ kind: "idle" });
          if (!disabled) take(e.dataTransfer.files);
        }}
      >
        <span className="koa-drop-icon" aria-hidden="true">
          {invalid ? <Ban size={20} /> : (icon ?? <Upload size={20} />)}
        </span>
        <span className="koa-drop-title">
          {drag.kind === "ok"
            ? drag.count === 1
              ? "Suelta el archivo para subirlo"
              : `Suelta ${drag.count} archivos para subirlos`
            : drag.kind === "type"
              ? `Solo se aceptan ${typeLabel}`
              : drag.kind === "many"
                ? `Sube hasta ${maxFiles} ${maxFiles === 1 ? "archivo" : "archivos"} a la vez`
                : title}
        </span>
        <span className="koa-drop-hint">
          {drag.kind === "many"
            ? `Estás arrastrando ${drag.count}`
            : drag.kind === "idle"
              ? (hint ?? `Arrastra aquí o toca para elegir · ${typeLabel}`)
              : typeLabel}
        </span>
        <input
          id={id}
          type="file"
          className="sr-only"
          accept={accept.join(",")}
          multiple={maxFiles > 1}
          disabled={disabled}
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="koa-drop-error">
          {error}
        </p>
      )}
    </div>
  );
}
