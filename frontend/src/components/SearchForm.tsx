import { useForm } from "react-hook-form";

interface FormValues {
  symbol: string;
}

interface Props {
  onSearch: (symbol: string) => void;
  isLoading: boolean;
}

export function SearchForm({ onSearch, isLoading }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>();

  return (
    <form onSubmit={handleSubmit((v) => onSearch(v.symbol.trim().toUpperCase()))} style={{ display: "flex", gap: 8 }}>
      <input
        {...register("symbol", { required: "Symbol is required", maxLength: 20 })}
        placeholder="BTC, ETH, SOL…"
        disabled={isLoading}
        style={{ flex: 1, padding: "8px 12px", fontSize: 16, borderRadius: 6, border: "1px solid #ccc" }}
      />
      <button
        type="submit"
        disabled={isLoading}
        style={{ padding: "8px 20px", fontSize: 16, borderRadius: 6, cursor: "pointer" }}
      >
        {isLoading ? "Loading…" : "Search"}
      </button>
      {errors.symbol && (
        <span style={{ color: "red", alignSelf: "center", fontSize: 13 }}>{errors.symbol.message}</span>
      )}
    </form>
  );
}
