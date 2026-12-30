import { NoEncontrada } from "@/componentes/publico/NoEncontrada";
import { sitioPublico } from "@/lib/servidor/publico";

export default async function NoExiste() {
  return <NoEncontrada whatsapp={(await sitioPublico()).whatsapp} />;
}
