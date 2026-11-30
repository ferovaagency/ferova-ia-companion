import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { uploadBookCover } from "@/lib/creative.functions";
import { IMAGE_LIMIT } from "@/lib/creative-input";
import { fileData } from "./CreativeBingo";
import { Button } from "@/components/ui/button";
import { ErrorNotice } from "./UI";
import { userError } from "@/lib/koa-data";
import { DropZone } from "@/components/ui/drop-zone";

export function CoverCrop({book,saved}:{book:string;saved:()=>Promise<void>}){
  const canvas=useRef<HTMLCanvasElement>(null);const [image,setImage]=useState<ImageBitmap>();const [x,setX]=useState(50);const [y,setY]=useState(50);const [zoom,setZoom]=useState(1);const [error,setError]=useState("");const [busy,setBusy]=useState(false);const run=useServerFn(uploadBookCover);
  useEffect(()=>{if(!image)return;const ctx=canvas.current?.getContext("2d");if(!ctx)return;const width=Math.min(image.width,image.height*2/3)/zoom;const height=width*1.5;ctx.drawImage(image,(image.width-width)*x/100,(image.height-height)*y/100,width,height,0,0,400,600);},[image,x,y,zoom]);
  useEffect(()=>()=>image?.close(),[image]);
  return <section className="border-t border-border py-4"><h3 className="mb-3 text-base">Portada desde mi dispositivo</h3><DropZone accept={["image/jpeg","image/png","image/webp"]} typeLabel="JPG, PNG o WebP de hasta 5 MB" title="Suelta aquí la foto de la portada" disabled={busy} onFiles={async([f])=>{if(!f)return;setError("");try{if(f.size>IMAGE_LIMIT||!["image/jpeg","image/png","image/webp"].includes(f.type))throw new Error("JPG, PNG o WebP de hasta 5 MB.");const b=await createImageBitmap(f);if(b.width>8192||b.height>8192||b.width<32||b.height<32){b.close();throw new Error("Tamaño válido: 32–8192 píxeles.");}setImage(b);setX(50);setY(50);setZoom(1);}catch(cause){setError(userError(cause));}}}/>{image&&<><canvas ref={canvas} width={400} height={600} aria-label="Vista previa de portada recortada" className="w-32 h-48 object-cover my-4"/>{([{name:"Horizontal",value:x,set:setX,min:0,max:100},{name:"Vertical",value:y,set:setY,min:0,max:100},{name:"Acercar",value:zoom,set:setZoom,min:1,max:3}]).map(c=><label key={c.name} className="block">{c.name}<input type="range" min={c.min} max={c.max} step={.01} value={c.value} onChange={e=>c.set(Number(e.target.value))} className="block w-full"/></label>)}<Button type="button" disabled={busy} className="mt-4" onClick={async()=>{setBusy(true);setError("");try{const element=canvas.current;if(!element)throw new Error("No hay portada.");const blob=await new Promise<Blob>((resolve,reject)=>element.toBlob(b=>b?resolve(b):reject(new Error("No pudimos recortar la portada.")),"image/png"));await run({data:{book,image:await fileData(blob)}});await saved();setImage(undefined);}catch(cause){setError(userError(cause));}finally{setBusy(false);}}}>{busy?"Guardando…":"Guardar portada privada"}</Button></>}{error&&<ErrorNotice>{error}</ErrorNotice>}</section>;
}