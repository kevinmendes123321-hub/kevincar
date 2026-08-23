# Plan: Modernize "Novo Lançamento" Modal

Modernize the visual interface of the launch modal in `src/routes/ordens.tsx` following the "Gestor Pro" emerald branding, improving hierarchy, and optimizing desktop layout to reduce scrolling.

## Design Changes

### 1. Modal Structure & Styles
- Update `DialogContent` to be wider on desktop (`sm:max-w-2xl` or similar).
- Apply emerald branding: dark background (`bg-card`), subtle emerald border (`border-primary/20`), and `rounded-[18px]`.
- Implement a sticky footer (`DialogFooter`) within the modal to keep actions always visible.
- Add professional scrollbar styling for the content area.

### 2. Header Reorganization
- Replace standard `DialogTitle` and `DialogDescription` with a modern hierarchy:
  - An icon box (emerald background) next to "Novo lançamento".
  - A sub-label indicating progress ("Etapa 1 de 2 — Veículo").
  - Informative text with an `Info` icon.

### 3. Field Layout & Icons
- **Stage 1 (Vehicle):**
  - **Placa:** Major highlight, inline "Ler placa por foto" button with camera icon.
  - **Grid Layout:** Organize Marca/Modelo and Ano/Cor into 2 columns on desktop.
  - **Secondary Fields:** Combustível/Categoria/UF in a 3-column row.
  - **Client Section:** Clean selection row with "+ Novo cliente" button.
  - **Launch Name:** Full-width field for internal identification.
- **Icons:** Add discrete Lucide icons inside all inputs (Car, Calendar, Palette, Fuel, Tag, MapPin, User) that turn emerald on focus.

### 4. Footers & Actions
- **Stage 1:** "Cancelar" (outline) and "Continuar para o serviço →" (emerald primary).
- **Stage 2:** "Voltar" and "Salvar" (with loading state).

## Technical Details

- **File:** `src/routes/ordens.tsx`.
- **Icons:** Use `lucide-react` (already installed).
- **Styling:** Use Tailwind CSS utility classes and oklch theme variables from `src/styles.css`.
- **Integrity:** Preserve all existing logic, state (form, items), and Supabase integrations. No changes to database or APIs.
- **Responsiveness:** Ensure single-column fallback for mobile and full-width modal adaptation.
