export type TipoItem = "carro" | "moto" | "bicicleta" | "outro";

export const TIPOS_ITEM: { value: TipoItem; label: string }[] = [
  { value: "carro", label: "Carro" },
  { value: "moto", label: "Moto" },
  { value: "bicicleta", label: "Bicicleta" },
  { value: "outro", label: "Item / Equipamento" },
];

export type CampoItem = {
  /** coluna da tabela veiculos ou chave dentro de atributos */
  key: string;
  label: string;
  /** true = guardado no JSON atributos */
  atributo?: boolean;
  numero?: boolean;
  placeholder?: string;
};

/** Campos exibidos por tipo de item. Placa é tratada à parte e é sempre opcional. */
export const CAMPOS_POR_TIPO: Record<TipoItem, CampoItem[]> = {
  carro: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "cor", label: "Cor" },
    { key: "km", label: "Quilometragem", numero: true },
    { key: "combustivel", label: "Combustível" },
    { key: "motor", label: "Motor", atributo: true, placeholder: "1.0, 1.6..." },
    { key: "chassi", label: "Chassi" },
    { key: "renavam", label: "Renavam" },
    { key: "municipio", label: "Município" },
    { key: "uf", label: "UF" },
  ],
  moto: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "cor", label: "Cor" },
    { key: "km", label: "Quilometragem", numero: true },
    { key: "cilindrada", label: "Cilindrada", atributo: true, placeholder: "160cc" },
    { key: "chassi", label: "Chassi" },
  ],
  bicicleta: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "aro", label: "Aro", atributo: true, placeholder: "29" },
    { key: "tipo_bike", label: "Tipo", atributo: true, placeholder: "MTB, speed, urbana..." },
    { key: "identificador", label: "Número de série" },
    { key: "cor", label: "Cor" },
  ],
  outro: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "identificador", label: "Identificador / nº de série" },
  ],
};

export type ConfigSegmento = {
  tipoPadrao: TipoItem;
  rotulo: string;
  rotuloPlural: string;
  /** mostra o campo de placa e a leitura por foto na interface principal */
  usaPlaca: boolean;
};

const PADROES: Record<string, ConfigSegmento> = {
  bicicleta: {
    tipoPadrao: "bicicleta",
    rotulo: "Bicicleta",
    rotuloPlural: "Bicicletas",
    usaPlaca: false,
  },
  moto: { tipoPadrao: "moto", rotulo: "Moto", rotuloPlural: "Motos", usaPlaca: true },
  outro: {
    tipoPadrao: "outro",
    rotulo: "Item / Equipamento",
    rotuloPlural: "Itens / Equipamentos",
    usaPlaca: false,
  },
};

const AUTOMOTIVO: ConfigSegmento = {
  tipoPadrao: "carro",
  rotulo: "Veículo",
  rotuloPlural: "Veículos",
  usaPlaca: true,
};

export function configSegmento(tipoNegocio?: string | null): ConfigSegmento {
  return PADROES[tipoNegocio ?? ""] ?? AUTOMOTIVO;
}

export const normalizarPlaca = (v: string) =>
  v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

export const placaOuNulo = (v: string) => {
  const p = normalizarPlaca(v);
  return p ? p : null;
};

export function rotuloItem(item: {
  nome_item?: string | null;
  placa?: string | null;
  marca?: string | null;
  modelo?: string | null;
}) {
  return (
    item.nome_item?.trim() ||
    item.placa ||
    [item.marca, item.modelo].filter(Boolean).join(" ") ||
    "Item sem identificação"
  );
}
