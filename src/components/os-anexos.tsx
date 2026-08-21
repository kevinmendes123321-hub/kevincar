import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  alternarVisibilidadeAnexo,
  enviarAnexo,
  listarAnexos,
  removerAnexo,
} from "@/lib/os-anexos.functions";

const ETAPAS = [
  { value: "entrada", label: "Entrada" },
  { value: "diagnostico", label: "Diagnóstico" },
  { value: "durante", label: "Durante o serviço" },
  { value: "depois", label: "Depois do serviço" },
  { value: "evidencia", label: "Evidência do orçamento" },
] as const;

type Etapa = (typeof ETAPAS)[number]["value"];

export function OsAnexos({ lancamentoId }: { lancamentoId: string }) {
  const [etapa, setEtapa] = useState<Etapa>("entrada");
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const listar = useServerFn(listarAnexos);
  const enviar = useServerFn(enviarAnexo);
  const alternar = useServerFn(alternarVisibilidadeAnexo);
  const remover = useServerFn(removerAnexo);

  const chave = ["os-anexos", lancamentoId];

  const { data: fotos = [], isLoading } = useQuery({
    queryKey: chave,
    queryFn: () => listar({ data: { lancamento_id: lancamentoId } }),
  });

  const invalidar = () => queryClient.invalidateQueries({ queryKey: chave });

  const upload = useMutation({
    mutationFn: async (arquivo: File) => {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
        reader.readAsDataURL(arquivo);
      });
      return enviar({
        data: {
          lancamento_id: lancamentoId,
          arquivo_base64: base64,
          etapa,
          visivel_cliente: false,
        },
      });
    },
    onSuccess: () => {
      toast.success("Foto adicionada (privada por padrão)");
      void invalidar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const visibilidade = useMutation({
    mutationFn: (v: { id: string; visivel_cliente: boolean }) => alternar({ data: v }),
    onSuccess: () => void invalidar(),
    onError: (e: Error) => toast.error(e.message),
  });

  const excluir = useMutation({
    mutationFn: (id: string) => remover({ data: { id } }),
    onSuccess: () => {
      toast.success("Foto removida");
      void invalidar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-3 rounded-xl border p-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label>Etapa da foto</Label>
          <Select value={etapa} onValueChange={(v) => setEtapa(v as Etapa)}>
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ETAPAS.map((e) => (
                <SelectItem key={e.value} value={e.value}>
                  {e.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
        >
          {upload.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          Adicionar foto
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            e.target.value = "";
            if (arquivo) upload.mutate(arquivo);
          }}
        />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando fotos…</p>
      ) : fotos.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma foto ainda. As fotos entram como privadas e só aparecem para o cliente quando
          você liberar.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {fotos.map((f) => (
            <figure key={f.id} className="space-y-1 rounded-lg border p-2">
              {f.url ? (
                <img
                  src={f.url}
                  alt={f.legenda ?? `Foto da ordem de serviço (${f.etapa})`}
                  loading="lazy"
                  className="h-28 w-full rounded-md object-cover"
                />
              ) : (
                <div className="h-28 w-full rounded-md bg-muted" />
              )}
              <figcaption className="text-xs text-muted-foreground">
                {ETAPAS.find((e) => e.value === f.etapa)?.label ?? f.etapa}
              </figcaption>
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  size="sm"
                  variant={f.visivel_cliente ? "secondary" : "ghost"}
                  onClick={() =>
                    visibilidade.mutate({ id: f.id, visivel_cliente: !f.visivel_cliente })
                  }
                >
                  {f.visivel_cliente ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  {f.visivel_cliente ? "Visível" : "Privada"}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remover foto"
                  onClick={() => excluir.mutate(f.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
