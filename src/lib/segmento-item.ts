export type TipoItem =
  | "carro"
  | "moto"
  | "bicicleta"
  | "caminhao"
  | "van"
  | "onibus"
  | "trator"
  | "maquina_agricola"
  | "quadriciclo"
  | "barco"
  | "jet_ski"
  | "gerador"
  | "empilhadeira"
  | "equipamento"
  | "outro";

export const TIPOS_ITEM: { value: TipoItem; label: string }[] = [
  { value: "carro", label: "Carro" },
  { value: "moto", label: "Moto" },
  { value: "bicicleta", label: "Bicicleta" },
  { value: "caminhao", label: "Caminhão" },
  { value: "van", label: "Van" },
  { value: "onibus", label: "Ônibus" },
  { value: "trator", label: "Trator" },
  { value: "maquina_agricola", label: "Máquina agrícola" },
  { value: "quadriciclo", label: "Quadriciclo" },
  { value: "barco", label: "Barco" },
  { value: "jet_ski", label: "Jet ski" },
  { value: "gerador", label: "Gerador" },
  { value: "empilhadeira", label: "Empilhadeira" },
  { value: "equipamento", label: "Item / Equipamento" },
  { value: "outro", label: "Outro" },
];

export type OpcaoCampo = { value: string; label: string };

export const COMBUSTIVEIS: OpcaoCampo[] = [
  { value: "Gasolina", label: "Gasolina" },
  { value: "Etanol", label: "Etanol" },
  { value: "Flex", label: "Flex" },
  { value: "Diesel", label: "Diesel" },
  { value: "Elétrico", label: "Elétrico" },
  { value: "Híbrido", label: "Híbrido" },
  { value: "GNV", label: "GNV" },
  { value: "Outro", label: "Outro" },
];

export const TIPOS_VEICULO: OpcaoCampo[] = [
  { value: "Carro", label: "Carro" },
  { value: "Moto", label: "Moto" },
  { value: "Caminhonete", label: "Caminhonete" },
  { value: "Caminhão", label: "Caminhão" },
  { value: "Van", label: "Van" },
  { value: "Ônibus", label: "Ônibus" },
  { value: "Bicicleta", label: "Bicicleta" },
  { value: "Outro", label: "Outro" },
];

export const UFS: OpcaoCampo[] = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
].map((uf) => ({ value: uf, label: uf }));

const semAcento = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

const APELIDOS: Record<string, Record<string, string>> = {
  combustivel: {
    alcool: "Etanol",
    "alcool/gasolina": "Flex",
    "gasolina/alcool": "Flex",
    "gasolina/etanol": "Flex",
    "etanol/gasolina": "Flex",
    biocombustivel: "Flex",
    "flex fuel": "Flex",
    eletrico: "Elétrico",
    hibrido: "Híbrido",
    "gas natural": "GNV",
    gnv: "GNV",
    "gasolina c": "Gasolina",
  },
  categoria: {
    automovel: "Carro",
    carro: "Carro",
    passageiro: "Carro",
    motocicleta: "Moto",
    motoneta: "Moto",
    ciclomotor: "Moto",
    picape: "Caminhonete",
    pickup: "Caminhonete",
    camioneta: "Caminhonete",
    caminhonete: "Caminhonete",
    utilitario: "Caminhonete",
    suv: "Carro",
    caminhao: "Caminhão",
    "caminhao trator": "Caminhão",
    onibus: "Ônibus",
    microonibus: "Van",
    van: "Van",
    furgao: "Van",
    bicicleta: "Bicicleta",
    bike: "Bicicleta",
  },
};

/** Converte um valor livre (API/IA) na opção correspondente do seletor. */
export function normalizarOpcao(key: string, valor: string): string {
  const bruto = valor.trim();
  if (!bruto) return "";
  const lista =
    key === "combustivel" ? COMBUSTIVEIS : key === "categoria" ? TIPOS_VEICULO : key === "uf" ? UFS : null;
  if (!lista) return bruto;

  if (key === "uf") {
    const up = semAcento(bruto).toUpperCase().replace(/[^A-Z]/g, "");
    const direto = UFS.find((o) => o.value === up.slice(0, 2));
    return direto ? direto.value : "";
  }

  const alvo = semAcento(bruto);
  const exata = lista.find((o) => semAcento(o.value) === alvo);
  if (exata) return exata.value;

  const apelido = APELIDOS[key]?.[alvo];
  if (apelido) return apelido;

  const parcialApelido = Object.entries(APELIDOS[key] ?? {}).find(([k]) => alvo.includes(k));
  if (parcialApelido) return parcialApelido[1];

  const parcial = lista.find((o) => alvo.includes(semAcento(o.value)));
  if (parcial) return parcial.value;

  return "Outro";
}

export type CampoItem = {
  /** coluna da tabela veiculos ou chave dentro de atributos */
  key: string;
  label: string;
  /** true = guardado no JSON atributos */
  atributo?: boolean;
  numero?: boolean;
  placeholder?: string;
  /** quando presente, o campo vira um seletor com opções predefinidas */
  opcoes?: OpcaoCampo[];
};

/** Campos exibidos por tipo de item. Placa é tratada à parte e é sempre opcional. */
export const CAMPOS_POR_TIPO: Record<TipoItem, CampoItem[]> = {
  carro: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "cor", label: "Cor" },
    { key: "km", label: "Quilometragem", numero: true },
    { key: "combustivel", label: "Combustível", opcoes: COMBUSTIVEIS },
    { key: " motor", label: "Motor", atributo: true, placeholder: "1.0, 1.6..." },
    { key: "chassi", label: "Chassi" },
    { key: "renavam", label: "Renavam" },
    { key: "municipio", label: "Município" },
    { key: "uf", label: "UF", opcoes: UFS },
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
  caminhao: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "cor", label: "Cor" },
    { key: "km", label: "Quilometragem", numero: true },
    { key: "combustivel", label: "Combustível", opcoes: COMBUSTIVEIS },
    { key: "chassi", label: "Chassi" },
  ],
  van: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "cor", label: "Cor" },
    { key: "km", label: "Quilometragem", numero: true },
    { key: "chassi", label: "Chassi" },
  ],
  onibus: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "cor", label: "Cor" },
    { key: "km", label: "Quilometragem", numero: true },
    { key: "chassi", label: "Chassi" },
  ],
  bicicleta: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "cor", label: "Cor" },
    { key: "tipo_bike", label: "Tipo de bicicleta", atributo: true, placeholder: "MTB, speed, urbana..." },
    { key: "aro", label: "Aro", atributo: true, placeholder: "29, 26..." },
    { key: "identificador", label: "Número de série" },
  ],
  trator: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Número de série" },
    { key: "km", label: "Horas de uso", numero: true },
  ],
  maquina_agricola: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Número de série" },
    { key: "km", label: "Horas de uso", numero: true },
  ],
  empilhadeira: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Número de série" },
    { key: "km", label: "Horas de uso", numero: true },
  ],
  gerador: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Número de série" },
    { key: "km", label: "Horas de uso", numero: true },
  ],
  quadriciclo: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Identificador / N/S" },
    { key: "km", label: "Quilometragem", numero: true },
  ],
  barco: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Identificador / N/S" },
    { key: "km", label: "Horas de uso", numero: true },
  ],
  jet_ski: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano", numero: true },
    { key: "identificador", label: "Identificador / N/S" },
    { key: "km", label: "Horas de uso", numero: true },
  ],
  equipamento: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "identificador", label: "Número de série / ID" },
  ],
  outro: [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "identificador", label: "Identificador / N/S" },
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
  equipamento: {
    tipoPadrao: "equipamento",
    rotulo: "Item / Equipamento",
    rotuloPlural: "Itens / Equipamentos",
    usaPlaca: false,
  },
  assistencia_celular: { tipoPadrao: "equipamento", rotulo: "Aparelho", rotuloPlural: "Aparelhos", usaPlaca: false },
  assistencia_informatica: { tipoPadrao: "equipamento", rotulo: "Equipamento", rotuloPlural: "Equipamentos", usaPlaca: false },
  refrigeracao: { tipoPadrao: "equipamento", rotulo: "Equipamento", rotuloPlural: "Equipamentos", usaPlaca: false },
  eletricista: { tipoPadrao: "equipamento", rotulo: "Local / Equipamento", rotuloPlural: "Locais / Equipamentos", usaPlaca: false },
  encanador: { tipoPadrao: "equipamento", rotulo: "Local do serviço", rotuloPlural: "Locais de serviço", usaPlaca: false },
  manutencao: { tipoPadrao: "equipamento", rotulo: "Item / Local", rotuloPlural: "Itens / Locais", usaPlaca: false },
  marcenaria: { tipoPadrao: "equipamento", rotulo: "Projeto / Item", rotuloPlural: "Projetos / Itens", usaPlaca: false },
  pintura: { tipoPadrao: "equipamento", rotulo: "Obra / Local", rotuloPlural: "Obras / Locais", usaPlaca: false },
  limpeza: { tipoPadrao: "equipamento", rotulo: "Local do serviço", rotuloPlural: "Locais de serviço", usaPlaca: false },
  outro: {
    tipoPadrao: "equipamento",
    rotulo: "Item / Serviço",
    rotuloPlural: "Itens / Serviços",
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
