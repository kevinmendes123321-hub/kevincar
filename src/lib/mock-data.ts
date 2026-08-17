export type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  veiculos: number;
  desde: string;
};

export type Veiculo = {
  id: string;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  cliente: string;
  km: number;
  status: "Em serviço" | "Aguardando peça" | "Pronto" | "Entregue";
};

export const clientes: Cliente[] = [
  { id: "1", nome: "Marcos Andrade", telefone: "(71) 98812-4455", email: "marcos.andrade@email.com", cidade: "Salvador", veiculos: 2, desde: "03/2023" },
  { id: "2", nome: "Juliana Ferreira", telefone: "(71) 99134-7781", email: "ju.ferreira@email.com", cidade: "Lauro de Freitas", veiculos: 1, desde: "08/2023" },
  { id: "3", nome: "Transportes Vale Norte", telefone: "(71) 3345-1180", email: "contato@valenorte.com.br", cidade: "Simões Filho", veiculos: 7, desde: "01/2022" },
  { id: "4", nome: "Rafael Souza", telefone: "(71) 98220-9012", email: "rafael.souza@email.com", cidade: "Camaçari", veiculos: 1, desde: "05/2024" },
  { id: "5", nome: "Patrícia Lima", telefone: "(71) 99677-3320", email: "patricia.lima@email.com", cidade: "Salvador", veiculos: 3, desde: "11/2021" },
  { id: "6", nome: "Auto Peças Barra", telefone: "(71) 3021-4477", email: "financeiro@apbarra.com.br", cidade: "Salvador", veiculos: 4, desde: "06/2020" },
];

export const veiculos: Veiculo[] = [
  { id: "1", placa: "JQP-2A18", modelo: "Onix 1.0 Turbo", marca: "Chevrolet", ano: 2021, cliente: "Marcos Andrade", km: 68420, status: "Em serviço" },
  { id: "2", placa: "PLM-7C90", modelo: "HB20 Comfort", marca: "Hyundai", ano: 2019, cliente: "Juliana Ferreira", km: 91230, status: "Aguardando peça" },
  { id: "3", placa: "BRA-1D22", modelo: "Sprinter 415", marca: "Mercedes-Benz", ano: 2020, cliente: "Transportes Vale Norte", km: 214800, status: "Em serviço" },
  { id: "4", placa: "OZK-5T31", modelo: "Strada Freedom", marca: "Fiat", ano: 2022, cliente: "Rafael Souza", km: 41500, status: "Pronto" },
  { id: "5", placa: "GHT-9K04", modelo: "Corolla XEi", marca: "Toyota", ano: 2018, cliente: "Patrícia Lima", km: 132700, status: "Entregue" },
  { id: "6", placa: "SDA-3F77", modelo: "Saveiro Robust", marca: "Volkswagen", ano: 2023, cliente: "Auto Peças Barra", km: 28900, status: "Em serviço" },
];

export const faturamentoSemana = [
  { dia: "Seg", valor: 1840 },
  { dia: "Ter", valor: 2260 },
  { dia: "Qua", valor: 1420 },
  { dia: "Qui", valor: 3180 },
  { dia: "Sex", valor: 4120 },
  { dia: "Sáb", valor: 2650 },
];

export const servicosDoDia = [
  { id: "OS-1042", veiculo: "Onix 1.0 Turbo · JQP-2A18", servico: "Revisão do alternador", mecanico: "Cleber", status: "Em serviço" as const },
  { id: "OS-1043", veiculo: "Sprinter 415 · BRA-1D22", servico: "Troca de bateria e cabos", mecanico: "Ivan", status: "Em serviço" as const },
  { id: "OS-1044", veiculo: "HB20 Comfort · PLM-7C90", servico: "Motor de partida", mecanico: "Cleber", status: "Aguardando peça" as const },
  { id: "OS-1045", veiculo: "Strada Freedom · OZK-5T31", servico: "Instalação de som", mecanico: "Diego", status: "Pronto" as const },
];

export type ServicoAgosto = {
  id: string;
  data: string;
  descricao: string;
  tipo: "Serviço" | "Scanner" | "Peça" | "Custo";
  valor: number;
  pago: boolean;
};

export const servicosAgosto: ServicoAgosto[] = [
  { id: "1", data: "31/07", descricao: "Onix - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "2", data: "31/07", descricao: "Scanner", tipo: "Scanner", valor: 70, pago: true },
  { id: "3", data: "03/08", descricao: "Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "4", data: "03/08", descricao: "Cobalt - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "5", data: "03/08", descricao: "Cobalt - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "6", data: "04/08", descricao: "Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "7", data: "04/08", descricao: "Strada - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "8", data: "06/08", descricao: "Courier - Serviço", tipo: "Serviço", valor: 120, pago: true },
  { id: "9", data: "06/08", descricao: "Courier - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "10", data: "07/08", descricao: "HB20 - Serviço", tipo: "Serviço", valor: 400, pago: true },
  { id: "11", data: "07/08", descricao: "HB20 - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "12", data: "07/08", descricao: "Gol - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "13", data: "10/08", descricao: "Palio", tipo: "Serviço", valor: 80, pago: true },
  { id: "14", data: "10/08", descricao: "Doblo - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "15", data: "10/08", descricao: "Doblo - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "16", data: "10/08", descricao: "Corsa - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "17", data: "10/08", descricao: "Fox - Arranque", tipo: "Peça", valor: 130, pago: true },
  { id: "18", data: "11/08", descricao: "I30 - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "19", data: "12/08", descricao: "Honda - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "20", data: "13/08", descricao: "Onix - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "21", data: "14/08", descricao: "Palio - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "22", data: "14/08", descricao: "Palio - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "23", data: "14/08", descricao: "HB20 - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "24", data: "14/08", descricao: "HB20 - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "25", data: "15/08", descricao: "Serviço (Sábado)", tipo: "Serviço", valor: 40, pago: false },
  { id: "26", data: "17/08", descricao: "Cerato - Serviço", tipo: "Serviço", valor: 180, pago: false },
  { id: "27", data: "17/08", descricao: "Cerato - Scanner", tipo: "Scanner", valor: 60, pago: false },
  { id: "28", data: "17/08", descricao: "Etios - Serviço", tipo: "Serviço", valor: 120, pago: true },
  { id: "29", data: "17/08", descricao: "Farol de Milha", tipo: "Peça", valor: 30, pago: false },
];

export const servicosJunho: ServicoAgosto[] = [
  { id: "j1", data: "00/06", descricao: "Doblo (Mundo do Clima) - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "j2", data: "00/06", descricao: "Strada - Serviço", tipo: "Serviço", valor: 250, pago: true },
  { id: "j3", data: "01/06", descricao: "Palio (OLV-8D26) - Serviço", tipo: "Serviço", valor: 180, pago: true },
  { id: "j4", data: "01/06", descricao: "Palio (OLV-8D26) - Scanner", tipo: "Scanner", valor: 50, pago: true },
  { id: "j5", data: "02/06", descricao: "Strada (PKC-4F33) - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "j6", data: "03/06", descricao: "Onix (PKJ-9A53) - Arranque", tipo: "Peça", valor: 150, pago: true },
  { id: "j7", data: "03/06", descricao: "Corsa (JOA-0A04) - Farol de Milha", tipo: "Peça", valor: 80, pago: true },
  { id: "j8", data: "05/06", descricao: "Palio (HIG0-0409) - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "j9", data: "05/06", descricao: "Palio (HIG0-0409) - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j10", data: "05/06", descricao: "Palio - Serviço", tipo: "Serviço", valor: 20, pago: true },
  { id: "j11", data: "05/06", descricao: "Kwid (QYI-2H28) - Serviço", tipo: "Serviço", valor: 120, pago: true },
  { id: "j12", data: "05/06", descricao: "Kwid (QYI-2H28) - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j13", data: "08/06", descricao: "Celta (JQS-2I67) - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "j14", data: "08/06", descricao: "Strada (FRJ-4F96) - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "j15", data: "09/06", descricao: "Fox - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "j16", data: "09/06", descricao: "Triton (OGE-1A79) - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "j17", data: "09/06", descricao: "Triton (OGE-1A79) - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j18", data: "09/06", descricao: "Palio - Serviço", tipo: "Serviço", valor: 90, pago: true },
  { id: "j19", data: "10/06", descricao: "Kwid (Salin) - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "j20", data: "10/06", descricao: "Strada - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "j21", data: "10/06", descricao: "Prisma - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "j22", data: "10/06", descricao: "Santana - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "j23", data: "11/06", descricao: "Saveiro (OZM-5J31) - Serviço", tipo: "Serviço", valor: 75, pago: true },
  { id: "j24", data: "12/06", descricao: "Etios - Scanner", tipo: "Scanner", valor: 50, pago: true },
  { id: "j25", data: "12/06", descricao: "ix35 - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "j26", data: "12/06", descricao: "ix35 - Scanner", tipo: "Scanner", valor: 80, pago: true },
  { id: "j27", data: "12/06", descricao: "Strada (Antoniel) - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "j28", data: "12/06", descricao: "Strada (Velocidade) - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "j29", data: "12/06", descricao: "Saveiro - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "j30", data: "12/06", descricao: "Saveiro - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j31", data: "15/06", descricao: "Montana - Alternador", tipo: "Peça", valor: 170, pago: true },
  { id: "j32", data: "15/06", descricao: "Siena (Kasia Colégio) - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "j33", data: "16/06", descricao: "Astra - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "j34", data: "16/06", descricao: "Siena - Serviço", tipo: "Serviço", valor: 30, pago: true },
  { id: "j35", data: "16/06", descricao: "Palio - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "j36", data: "17/06", descricao: "Silvan - Serviço", tipo: "Serviço", valor: 300, pago: true },
  { id: "j37", data: "17/06", descricao: "Strada (Alexandre Crediário) - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "j38", data: "18/06", descricao: "Gol - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "j39", data: "18/06", descricao: "Reboque - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "j40", data: "19/06", descricao: "Celta - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "j41", data: "19/06", descricao: "Classic - Serviço", tipo: "Serviço", valor: 20, pago: true },
  { id: "j42", data: "19/06", descricao: "Fox (NTD-1E79) - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "j43", data: "19/06", descricao: "Uno - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "j44", data: "19/06", descricao: "Saveiro - Serviço", tipo: "Serviço", valor: 30, pago: true },
  { id: "j45", data: "22/06", descricao: "Onix - Serviço", tipo: "Serviço", valor: 250, pago: true },
  { id: "j46", data: "25/06", descricao: "Gol - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j47", data: "25/06", descricao: "Strada - Serviço", tipo: "Serviço", valor: 160, pago: true },
  { id: "j48", data: "25/06", descricao: "Palio - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "j49", data: "25/06", descricao: "Saveiro - Reboque", tipo: "Serviço", valor: 50, pago: true },
  { id: "j50", data: "26/06", descricao: "Frontier - Serviço", tipo: "Serviço", valor: 180, pago: true },
  { id: "j51", data: "26/06", descricao: "Honda Civic - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "j52", data: "26/06", descricao: "Uno - Serviço", tipo: "Serviço", valor: 30, pago: true },
  { id: "j53", data: "29/06", descricao: "Uno (Edi) - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "j54", data: "29/06", descricao: "Mobi - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "j55", data: "29/06", descricao: "Mobi - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j56", data: "30/06", descricao: "Corolla - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "j57", data: "30/06", descricao: "Onix - Serviço (desconto aplicado)", tipo: "Serviço", valor: 50, pago: true },
  { id: "j58", data: "30/06", descricao: "Onix - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "j59", data: "30/06", descricao: "Siena - Serviço", tipo: "Serviço", valor: 50, pago: true },
];

export const servicosJulho: ServicoAgosto[] = [
  { id: "ju1", data: "01/07", descricao: "HB20 - Serviço", tipo: "Serviço", valor: 300, pago: true },
  { id: "ju2", data: "01/07", descricao: "Cerato - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "ju3", data: "02/07", descricao: "Jeep - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "ju4", data: "02/07", descricao: "S10 - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "ju5", data: "02/07", descricao: "Mobi - Serviço", tipo: "Serviço", valor: 20, pago: true },
  { id: "ju6", data: "02/07", descricao: "Palio - Serviço", tipo: "Serviço", valor: 20, pago: true },
  { id: "ju7", data: "06/07", descricao: "Focus - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "ju8", data: "06/07", descricao: "Focus - Scanner", tipo: "Scanner", valor: 70, pago: true },
  { id: "ju9", data: "06/07", descricao: "Courier - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "ju10", data: "06/07", descricao: "Courier - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju11", data: "06/07", descricao: "Renault Captur - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "ju12", data: "06/07", descricao: "Gol - Serviço", tipo: "Serviço", valor: 50, pago: true },
  { id: "ju13", data: "07/07", descricao: "Onix - Alternador", tipo: "Peça", valor: 200, pago: true },
  { id: "ju14", data: "07/07", descricao: "Corsa - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "ju15", data: "08/07", descricao: "Mobi - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "ju16", data: "08/07", descricao: "Mobi - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju17", data: "09/07", descricao: "Argo - Scanner", tipo: "Scanner", valor: 70, pago: true },
  { id: "ju18", data: "09/07", descricao: "Fiesta - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju19", data: "10/07", descricao: "Strada - Serviço", tipo: "Serviço", valor: 300, pago: true },
  { id: "ju20", data: "10/07", descricao: "Strada - Módulo", tipo: "Peça", valor: 600, pago: true },
  { id: "ju21", data: "10/07", descricao: "Strada - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju22", data: "10/07", descricao: "Strada - Conector (custo)", tipo: "Custo", valor: -30, pago: false },
  { id: "ju23", data: "10/07", descricao: "Carrier - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "ju24", data: "10/07", descricao: "HB20 - Serviço", tipo: "Serviço", valor: 180, pago: true },
  { id: "ju25", data: "13/07", descricao: "Strada - Reboque", tipo: "Serviço", valor: 50, pago: true },
  { id: "ju26", data: "13/07", descricao: "Cerato - Boia", tipo: "Peça", valor: 80, pago: true },
  { id: "ju27", data: "13/07", descricao: "S10 - Reboque", tipo: "Serviço", valor: 150, pago: true },
  { id: "ju28", data: "14/07", descricao: "Argo - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "ju29", data: "15/07", descricao: "Spin - Reboque", tipo: "Serviço", valor: 280, pago: true },
  { id: "ju30", data: "16/07", descricao: "Strada - Serviço", tipo: "Serviço", valor: 55, pago: true },
  { id: "ju31", data: "17/07", descricao: "VW - Alternador", tipo: "Peça", valor: 130, pago: true },
  { id: "ju32", data: "17/07", descricao: "Tempra - Serviço", tipo: "Serviço", valor: 30, pago: true },
  { id: "ju33", data: "20/07", descricao: "Palio - Farol", tipo: "Peça", valor: 50, pago: true },
  { id: "ju34", data: "20/07", descricao: "Palio - Farol (Outro)", tipo: "Peça", valor: 50, pago: true },
  { id: "ju35", data: "20/07", descricao: "Prisma - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju36", data: "20/07", descricao: "Siena - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "ju37", data: "20/07", descricao: "Siena - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju38", data: "21/07", descricao: "Strada - Painel", tipo: "Peça", valor: 200, pago: true },
  { id: "ju39", data: "22/07", descricao: "Corsa - Serviço", tipo: "Serviço", valor: 100, pago: true },
  { id: "ju40", data: "22/07", descricao: "Corsa - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "ju41", data: "23/07", descricao: "Cronos - Serviço", tipo: "Serviço", valor: 200, pago: true },
  { id: "ju42", data: "23/07", descricao: "S10 - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "ju43", data: "23/07", descricao: "Uno - Serviço", tipo: "Serviço", valor: 120, pago: true },
  { id: "ju44", data: "23/07", descricao: "Fiorino - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "ju45", data: "24/07", descricao: "Reboque - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "ju46", data: "27/07", descricao: "Copo da Bomba - Serviço", tipo: "Serviço", valor: 40, pago: true },
  { id: "ju47", data: "27/07", descricao: "Montana - Serviço", tipo: "Serviço", valor: 150, pago: true },
  { id: "ju48", data: "27/07", descricao: "Boia - Serviço", tipo: "Serviço", valor: 30, pago: true },
  { id: "ju49", data: "28/07", descricao: "Saveiro - Serviço", tipo: "Serviço", valor: 60, pago: true },
  { id: "ju50", data: "28/07", descricao: "Kicks - Serviço", tipo: "Serviço", valor: 80, pago: true },
  { id: "ju51", data: "28/07", descricao: "Kicks - Scanner", tipo: "Scanner", valor: 60, pago: true },
  { id: "ju52", data: "28/07", descricao: "Kicks - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "ju53", data: "29/07", descricao: "Palio - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "ju54", data: "29/07", descricao: "Tracker - Serviço", tipo: "Serviço", valor: 70, pago: true },
  { id: "ju55", data: "30/07", descricao: "Siena - Água do Para-brisa", tipo: "Serviço", valor: 20, pago: true },
];

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
