"use client";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { DatosDe, NombreVista } from "@/lib/panel/vistas";

export type Params = Record<string, string | undefined>;
type Pantallas = { [N in NombreVista]: ComponentType<{ datos: DatosDe<N>; params: Params }> };

const PANTALLAS: Pantallas = {
  hoy: dynamic(() => import("./pantallas/Hoy").then((m) => m.Hoy)),
  pedidos: dynamic(() => import("./pantallas/Pedidos").then((m) => m.Pedidos)),
  pedido: dynamic(() => import("./pantallas/PedidoDetalle").then((m) => m.PedidoDetalle)),
  nuevoPedido: dynamic(() => import("./pantallas/NuevoPedido").then((m) => m.NuevoPedido)),
  reparto: dynamic(() => import("./pantallas/Reparto").then((m) => m.PantallaReparto)),
  productos: dynamic(() => import("./pantallas/Productos").then((m) => m.Productos)),
  producto: dynamic(() => import("./pantallas/ProductoFicha").then((m) => m.ProductoFicha)),
  aumento: dynamic(() => import("./pantallas/Aumento").then((m) => m.Aumento)),
  historial: dynamic(() => import("./pantallas/Aumento").then((m) => m.Historial)),
  lista: dynamic(() => import("./pantallas/ListaPrecios").then((m) => m.ListaPrecios)),
  compras: dynamic(() => import("./pantallas/Compras").then((m) => m.Compras)),
  clientes: dynamic(() => import("./pantallas/Clientes").then((m) => m.Clientes)),
  cliente: dynamic(() => import("./pantallas/Clientes").then((m) => m.ClienteFicha)),
  ferias: dynamic(() => import("./pantallas/Ferias").then((m) => m.Ferias)),
  piezas: dynamic(() => import("./pantallas/Piezas").then((m) => m.Piezas)),
  numeros: dynamic(() => import("./pantallas/Numeros").then((m) => m.Numeros)),
  ajustes: dynamic(() => import("./pantallas/Ajustes").then((m) => m.Ajustes)),
};
export function Pantalla({ vista, datos, params }: { vista: NombreVista; datos: unknown; params: Params }) {
  const C = PANTALLAS[vista] as ComponentType<{ datos: unknown; params: Params }>;
  return <C datos={datos} params={params} />;
}
