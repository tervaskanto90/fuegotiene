"use client";

import { useEffect } from "react";

/**
 * Si la dirección trae el ancla de un `<details>` (`/expediente#reparto-s01e03`,
 * que es adonde lleva el destacado de la portada), lo abre y lo deja debajo de
 * la cabecera fija. El navegador salta solo al ancla, pero no abre el
 * `<details>`: sin esto se llega a un renglón cerrado. Sin JavaScript se cae
 * igual en el capítulo, cerrado.
 */
export default function AbrirAncla() {
  useEffect(() => {
    const abrir = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (!(el instanceof HTMLDetailsElement)) return;
      el.open = true;
      el.scrollIntoView({ block: "start" });
    };
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, []);
  return null;
}
