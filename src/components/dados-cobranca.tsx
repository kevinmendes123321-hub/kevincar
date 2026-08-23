import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  COBRANCA_VAZIA,
  cobrancaCompleta,
  digitos,
  formatarCep,
  formatarDocumento,
  validarCobranca,
  type DadosCobranca,
} from "@/lib/cobranca";
import {
  obterDadosCobranca,
  salvarDadosCobranca,
} from "@/lib/assinatura-asaas.functions";

type Props = {
  onStatus?: (completo: boolean) => void;
};

export function DadosCobranca({ onStatus }: Props) {
  const carregar = useServerFn(obterDadosCobranca);
  const salvar = useServerFn(salvarDadosCobranca);

  const [form, setForm] = useState<DadosCobranca>(COBRANCA_VAZIA);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erros, setErros] = useState<Partial<Record<keyof DadosCobranca, string>>>({});

  useEffect(() => {
    let vivo = true;
    void (async () => {
      try {
        const r = await carregar({});
        if (!vivo) return;
        setForm(r.dados);
        onStatus?.(cobrancaCompleta(r.dados));
      } catch {
        // sem permissão (não é dono) — o card não é exibido nesse caso
      } finally {
        if (vivo) setCarregando(false);
      }
    })();
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const campo = (k: keyof DadosCobranca) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  async function buscarCep(valor: string) {
    const cep = digitos(valor);
    if (cep.length !== 8) return;
    setBuscandoCep(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const d = (await r.json()) as Record<string, string> & { erro?: boolean };
      if (d?.erro) return;
      setForm((f) => ({
        ...f,
        endereco: f.endereco || d["logradouro"] || "",
        bairro: f.bairro || d["bairro"] || "",
        cidade: d["localidade"] || f.cidade,
        uf: (d["uf"] || f.uf).toUpperCase(),
      }));
    } catch {
      // preenchimento manual continua disponível
    } finally {
      setBuscandoCep(false);
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const problemas = validarCobranca(form);
    setErros(problemas);
    if (Object.keys(problemas).length) {
      toast.error("Revise os campos destacados.");
      return;
    }
    setSalvando(true);
    try {
      const r = await salvar({ data: { dados: form } });
      if (!r.ok) {
        setErros(r.erros ?? {});
        toast.error(r.mensagem || "Não foi possível salvar.");
        return;
      }
      toast.success("Dados de cobrança salvos.");
      onStatus?.(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  const erro = (k: keyof DadosCobranca) =>
    erros[k] ? <p className="text-xs text-destructive">{erros[k]}</p> : null;

  if (carregando) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando dados de cobrança...
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h2 className="text-xl font-semibold text-foreground">Dados de cobrança</h2>
        <p className="text-sm text-muted-foreground">
          Preencha os dados do responsável para emissão de cobranças automáticas.
        </p>
      </div>
      
      <form className="grid gap-6" onSubmit={(e) => void enviar(e)}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="cob-responsavel">Nome completo</Label>
            <Input id="cob-responsavel" autoComplete="name" className="h-11 bg-background/50" {...campo("responsavel")} />
            {erro("responsavel")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cob-documento">CPF ou CNPJ</Label>
            <Input
              id="cob-documento"
              inputMode="numeric"
              className="h-11 bg-background/50"
              value={formatarDocumento(form.documento)}
              onChange={(e) => setForm((f) => ({ ...f, documento: digitos(e.target.value) }))}
            />
            {erro("documento")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cob-email">E-mail</Label>
            <Input id="cob-email" type="email" autoComplete="email" className="h-11 bg-background/50" {...campo("email")} />
            {erro("email")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cob-telefone">Telefone</Label>
            <Input id="cob-telefone" inputMode="tel" className="h-11 bg-background/50" {...campo("telefone")} />
            {erro("telefone")}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="space-y-2 md:col-span-1">
            <Label htmlFor="cob-cep">CEP</Label>
            <div className="relative">
              <Input
                id="cob-cep"
                inputMode="numeric"
                autoComplete="postal-code"
                className="h-11 bg-background/50"
                value={formatarCep(form.cep)}
                onChange={(e) => setForm((f) => ({ ...f, cep: digitos(e.target.value) }))}
                onBlur={(e) => void buscarCep(e.target.value)}
              />
              {buscandoCep && (
                <Loader2 className="absolute right-3 top-3 h-5 w-5 animate-spin text-primary" />
              )}
            </div>
            {erro("cep")}
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cob-endereco">Endereço</Label>
            <Input id="cob-endereco" autoComplete="address-line1" className="h-11 bg-background/50" {...campo("endereco")} />
            {erro("endereco")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cob-numero">Número</Label>
            <Input id="cob-numero" className="h-11 bg-background/50" {...campo("endereco_numero")} />
            {erro("endereco_numero")}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cob-bairro">Bairro</Label>
            <Input id="cob-bairro" className="h-11 bg-background/50" {...campo("bairro")} />
            {erro("bairro")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cob-cidade">Cidade</Label>
            <Input id="cob-cidade" className="h-11 bg-background/50" {...campo("cidade")} />
            {erro("cidade")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cob-uf">UF</Label>
            <Input
              id="cob-uf"
              maxLength={2}
              className="h-11 bg-background/50"
              value={form.uf}
              onChange={(e) =>
                setForm((f) => ({ ...f, uf: e.target.value.toUpperCase().slice(0, 2) }))
              }
            />
            {erro("uf")}
          </div>
        </div>

        <div className="pt-2">
          <Button type="submit" size="lg" className="w-full md:w-auto h-12 px-8 text-base shadow-sm hover:shadow-md transition-all" disabled={salvando}>
            {salvando ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <Save className="mr-2 h-5 w-5" />
            )}
            Salvar dados de cobrança
          </Button>
        </div>
      </form>
    </div>
  );
}
